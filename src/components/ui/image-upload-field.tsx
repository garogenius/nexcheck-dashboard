'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import { Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react'
import { NexButton } from '@/components/ui/design-system'
import { useToast } from '@/context/toast-context'
import { ApiClientError, uploadsApi } from '@/lib/api'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export interface ImageUploadFieldProps {
  id: string
  label: string
  purpose: 'PROFILE_PICTURE' | 'ORGANIZATION_LOGO'
  value: string
  onChange: (url: string) => void
  helperText?: string
  disabled?: boolean
}

export function ImageUploadField({
  id,
  label,
  purpose,
  value,
  onChange,
  helperText = 'PNG, JPG, or WEBP up to 5 MB (stored in Cloudflare R2 / Cloudinary).',
  disabled = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const [uploading, setUploading] = useState(false)

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
      toast.error('Please upload a PNG, JPG, or WEBP image file.')
      return
    }
    if (file.size > MAX_BYTES) {
      toast.error('Image must be 5 MB or smaller.')
      return
    }

    setUploading(true)
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = () => reject(new Error('Unable to read selected file.'))
        reader.readAsDataURL(file)
      })

      const uploaded = await uploadsApi.uploadImage({
        purpose,
        filename: file.name,
        mimeType: file.type as (typeof ALLOWED_TYPES)[number],
        dataBase64,
      })

      onChange(uploaded.url)
      toast.success(
        `${label} uploaded successfully${uploaded.provider ? ` (${uploaded.provider.replace(/_/g, ' ')})` : ''}.`
      )
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to upload image.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-[#031E49]">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
        {value ? (
          <img
            src={value}
            alt={label}
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-slate-400">
            <ImageIcon className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id={id}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => void handleFileSelect(e)}
              className="hidden"
            />
            <NexButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={disabled || uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00B16A]" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5 text-[#0B5ED7]" />
                  {value ? 'Replace Image' : 'Upload Image'}
                </>
              )}
            </NexButton>

            {value && (
              <NexButton
                type="button"
                size="sm"
                variant="danger"
                icon={Trash2}
                disabled={disabled || uploading}
                onClick={() => {
                  onChange('')
                  toast.info(`${label} removed.`)
                }}
              >
                Remove
              </NexButton>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>
        </div>
      </div>
    </div>
  )
}
