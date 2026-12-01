'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import { CheckCircle2, ExternalLink, FileText, Loader2, Trash2, Upload } from 'lucide-react'
import { useToast } from '@/context/toast-context'
import { ApiClientError, uploadsApi } from '@/lib/api'
import type { ComplianceDocumentType, UploadedOnboardingDocumentRef } from '@/lib/types'

const ALLOWED_DOC_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'] as const
const MAX_DOC_BYTES = 10 * 1024 * 1024 // 10 MB

interface DocumentUploadFieldProps {
  id: string
  label: string
  documentType: ComplianceDocumentType
  required?: boolean
  helperText?: string
  value: UploadedOnboardingDocumentRef | null
  onChange: (doc: UploadedOnboardingDocumentRef | null) => void
}

export function DocumentUploadField({
  id,
  label,
  documentType,
  required = false,
  helperText = 'PDF, PNG, JPG, or WEBP up to 10 MB.',
  value,
  onChange,
}: DocumentUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const [uploading, setUploading] = useState(false)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!ALLOWED_DOC_TYPES.includes(file.type as (typeof ALLOWED_DOC_TYPES)[number])) {
      toast.error('Only PDF, PNG, JPEG, or WEBP files are supported.')
      return
    }
    if (file.size > MAX_DOC_BYTES) {
      toast.error('Document must be 10 MB or smaller.')
      return
    }

    setUploading(true)
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Unable to read the selected file.'))
        reader.readAsDataURL(file)
      })

      const uploaded = await uploadsApi.uploadOnboardingDocument({
        documentType,
        documentTitle: label,
        filename: file.name,
        mimeType: file.type as (typeof ALLOWED_DOC_TYPES)[number],
        dataBase64,
      })

      onChange({
        mediaId: uploaded.mediaId,
        documentType,
        documentTitle: label,
        fileUrl: uploaded.fileUrl,
        filename: uploaded.filename,
      })
      toast.success(`${label} uploaded successfully.`)
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to upload document.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#061224]">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              value
                ? 'border-[#00B16A]/30 bg-[#00B16A]/10 text-[#008751]'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            {value ? <CheckCircle2 className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            {value ? (
              <>
                <div className="truncate text-xs font-semibold text-[#031E49]">
                  {value.filename || value.documentTitle}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[#008751]">
                  <span>Uploaded</span>
                  {value.fileUrl && (
                    <a
                      href={value.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#0B5ED7] hover:underline"
                    >
                      Preview <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="text-xs font-medium text-slate-700">No file uploaded yet</div>
                <div className="text-[11px] text-slate-500">{helperText}</div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#031E49] transition hover:bg-slate-50 disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00B16A]" />
            ) : (
              <Upload className="h-3.5 w-3.5 text-[#00B16A]" />
            )}
            {uploading ? 'Uploading...' : value ? 'Replace' : 'Upload File'}
          </button>
          {value && !uploading && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              aria-label={`Remove ${label}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
