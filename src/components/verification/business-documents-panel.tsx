'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ExternalLink, FileText, Upload } from 'lucide-react'
import { NexButton, NexCard, NexTable } from '@/components/ui/design-system'
import { useToast } from '@/context/toast-context'
import { ApiClientError, organizationsApi, uploadsApi } from '@/lib/api'
import type { ComplianceDocumentType, OrganizationDocumentItem } from '@/lib/types'

const DOC_TYPES: Array<{ value: ComplianceDocumentType; label: string }> = [
  { value: 'CAC_CERTIFICATE', label: 'CAC Certificate of Incorporation' },
  { value: 'MEMART', label: 'Memorandum & Articles of Association (MEMART)' },
  { value: 'CAC_STATUS_REPORT', label: 'CAC Status Report (Form CAC 1.1)' },
  { value: 'TIN_CERTIFICATE', label: 'Tax Identification Number (TIN) Certificate' },
  { value: 'BOARD_RESOLUTION', label: 'Board Resolution' },
  { value: 'REGULATORY_LICENSE', label: 'CBN / Regulatory Operating License' },
  { value: 'DIRECTOR_ID', label: 'Director Government ID' },
  { value: 'UTILITY_BILL', label: 'Utility Bill (Proof of Address)' },
  { value: 'BANK_STATEMENT', label: 'Corporate Bank Statement (Proof of Address)' },
  { value: 'OTHER_DOCUMENT', label: 'Other Compliance Document' },
]

const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] as const

interface BusinessDocumentsPanelProps {
  organizationId: string
  organizationName: string
}

export function BusinessDocumentsPanel({
  organizationId,
  organizationName,
}: BusinessDocumentsPanelProps) {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)

  const [documents, setDocuments] = useState<OrganizationDocumentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  const [documentType, setDocumentType] = useState<ComplianceDocumentType>('CAC_CERTIFICATE')
  const [documentTitle, setDocumentTitle] = useState('')
  const [documentNumber, setDocumentNumber] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const loadDocuments = useCallback(async () => {
    setLoading(true)
    try {
      const list = await organizationsApi.listDocuments(organizationId)
      setDocuments(list)
    } catch {
      // Quiet initial load
    } finally {
      setLoading(false)
    }
  }, [organizationId])

  useEffect(() => {
    void loadDocuments()
  }, [loadDocuments])

  function handleFilePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (!file) return
    if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
      toast.error('Please upload a PDF, PNG, JPEG, or WEBP document.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Document file must be 10 MB or smaller.')
      return
    }
    setSelectedFile(file)
    if (!documentTitle.trim()) {
      const matched = DOC_TYPES.find((d) => d.value === documentType)
      setDocumentTitle(matched?.label ?? file.name)
    }
  }

  async function handleUpload(e: FormEvent) {
    e.preventDefault()
    if (!selectedFile) {
      toast.error('Please choose a PDF or image document file to upload.')
      return
    }
    setUploading(true)
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Unable to read selected file.'))
        reader.readAsDataURL(selectedFile)
      })

      const uploaded = await uploadsApi.uploadDocument({
        organizationId,
        documentType,
        documentTitle: documentTitle.trim() || selectedFile.name,
        documentNumber: documentNumber.trim() || null,
        filename: selectedFile.name,
        mimeType: selectedFile.type as (typeof ALLOWED_TYPES)[number],
        dataBase64,
      })

      setSelectedFile(null)
      setDocumentTitle('')
      setDocumentNumber('')
      if (fileRef.current) fileRef.current.value = ''
      await loadDocuments()
      toast.success(
        `${uploaded.documentTitle} uploaded and queued for Compliance review.`,
        'Document Uploaded'
      )
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to upload compliance document.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-4">
      <NexCard
        title="Corporate & CAC Document Vault"
        subtitle={`Upload your registered corporate documents (Certificate of Incorporation, MEMART, CAC Status Report, Regulatory License, and Proof of Address) for ${organizationName}.`}
      >
        <form onSubmit={handleUpload} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#031E49]">Document Type</label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as ComplianceDocumentType)}
              className="nex-input px-3 py-2"
            >
              {DOC_TYPES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#031E49]">Document Title</label>
            <input
              required
              type="text"
              value={documentTitle}
              onChange={(e) => setDocumentTitle(e.target.value)}
              placeholder="e.g. CAC Certificate RC-1948201"
              className="nex-input px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#031E49]">
              RC / Reference Number
            </label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="Optional reference number"
              className="nex-input px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#031E49]">
              Select File (PDF / Image, max 10 MB)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={handleFilePick}
              className="hidden"
            />
            <NexButton
              type="button"
              variant="secondary"
              icon={Upload}
              onClick={() => fileRef.current?.click()}
              className="w-full"
            >
              {selectedFile ? selectedFile.name.slice(0, 22) : 'Choose Document File'}
            </NexButton>
          </div>

          <div className="flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-4">
            <span className="text-[11px] text-slate-500">
              Uploaded corporate documents are manually reviewed and verified by NexCheck System &
              Compliance Administrators.
            </span>
            <NexButton type="submit" variant="primary" loading={uploading} icon={FileText}>
              Upload for Manual Review
            </NexButton>
          </div>
        </form>
      </NexCard>

      <NexTable
        headers={[
          { label: 'Document' },
          { label: 'Type' },
          { label: 'Uploaded' },
          { label: 'Manual Review Status' },
          { label: 'Reviewer Notes' },
          { label: 'File', align: 'right' },
        ]}
        loading={loading}
        loadingText="Loading corporate compliance documents..."
        isEmpty={documents.length === 0}
        emptyTitle="No corporate documents uploaded yet"
        emptyDescription="Upload your CAC certificate, MEMART, status report, or proof of address above for compliance verification."
      >
        {documents.map((doc) => (
          <tr key={doc.id} className="hover:bg-[#F8FAFC]">
            <td className="px-4 py-2.5">
              <div className="font-semibold text-[#031E49]">{doc.documentTitle}</div>
              <div className="text-[11px] text-slate-500">
                {doc.filename} {doc.documentNumber ? `· ${doc.documentNumber}` : ''}
              </div>
            </td>
            <td className="px-4 py-2.5 text-slate-600">{doc.documentType.replace(/_/g, ' ')}</td>
            <td className="px-4 py-2.5 text-[11px] font-medium text-slate-500">
              {new Date(doc.createdAt).toLocaleDateString()}
            </td>
            <td
              className={`px-4 py-2.5 font-bold ${
                doc.reviewStatus === 'APPROVED'
                  ? 'text-[#00B16A]'
                  : doc.reviewStatus === 'REJECTED'
                    ? 'text-red-600'
                    : 'text-amber-600'
              }`}
            >
              {doc.reviewStatus.replace(/_/g, ' ')}
            </td>
            <td className="max-w-[220px] truncate px-4 py-2.5 text-slate-600">
              {doc.reviewNotes || 'Awaiting compliance review'}
            </td>
            <td className="px-4 py-2.5 text-right">
              <a
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0B5ED7] hover:underline"
              >
                View
                <ExternalLink className="h-3 w-3" />
              </a>
            </td>
          </tr>
        ))}
      </NexTable>
    </div>
  )
}
