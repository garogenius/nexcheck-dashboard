'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import { AlertCircle, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react'
import { ApiClientError, uploadsApi } from '@/lib/api'

interface ImageUploadFieldProps {
  id: string
  label: string
  purpose: 'PROFILE_PICTURE' | 'ORGANIZATION_LOGO'
  value: string
  onChange: (url: string) => void
  disabled?: boolean
  helperText?: string
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024 // 2 MB

export function ImageUploadField({
  id,
  label,
  purpose,
  value,
  onChange,
  disabled = false,
  helperText = 'PNG, JPG, or WEBP up to 2 MB.',
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError(null)
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please select a PNG, JPEG, or WEBP image file.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('Image file must be 2 MB or smaller.')
      return
    }

    setUploading(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result ?? ''))
        reader.onerror = () => reject(new Error('Failed to read selected file.'))
        reader.readAsDataURL(file)
      })

      const uploaded = await uploadsApi.uploadImage({
        purpose,
        filename: file.name,
        mimeType: file.type as 'image/png' | 'image/jpeg' | 'image/webp',
        dataBase64: dataUrl,
      })

      onChange(uploaded.url)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to upload image file.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-[#061224]">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-3">
        {value ? (
          <img
            src={value}
            alt={label}
            className={`h-12 w-12 shrink-0 border border-slate-200 bg-white object-cover ${
              purpose === 'PROFILE_PICTURE' ? 'rounded-full' : 'rounded-lg'
            }`}
          />
        ) : (
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center border border-slate-200 bg-white text-slate-400 ${
              purpose === 'PROFILE_PICTURE' ? 'rounded-full' : 'rounded-lg'
            }`}
          >
            <ImageIcon className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileChange(e)}
            disabled={disabled || uploading}
            className="sr-only"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#031E49] transition hover:bg-slate-50 disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00B16A]" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  {value ? 'Replace Image' : 'Upload Image'}
                </>
              )}
            </button>
            {value && !disabled && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>
        </div>
      </div>

      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
