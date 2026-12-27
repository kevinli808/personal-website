import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type ProjectImageProps = {
  src: string
  alt: string
  width: number
  height: number
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'low' | 'auto'
}

export default function ProjectImage({ src, alt, width, height, loading, fetchPriority }: ProjectImageProps) {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      } else if (event.key === 'Tab') {
        event.preventDefault()
        closeRef.current?.focus()
      }
    }

    dialogRef.current?.focus()
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      triggerRef.current?.focus()
    }
  }, [isOpen])

  const openOnFinePointer = () => {
    if (window.matchMedia('(pointer: fine)').matches) setIsOpen(true)
  }

  return (
    <>
      <button
        ref={triggerRef}
        className="project-image-trigger"
        type="button"
        aria-label={`Enlarge image: ${alt}`}
        onClick={openOnFinePointer}
      >
        <img src={src} width={width} height={height} alt={alt} loading={loading} fetchPriority={fetchPriority} />
      </button>
      {isOpen && createPortal(
        <div className="project-lightbox-backdrop" onClick={event => {
          if (event.target === event.currentTarget) setIsOpen(false)
        }}>
          <div
            ref={dialogRef}
            className="project-lightbox-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Image preview: ${alt}`}
            tabIndex={-1}
          >
            <button ref={closeRef} className="project-lightbox-close" type="button" aria-label="Close enlarged image" onClick={() => setIsOpen(false)}>×</button>
            <img src={src} width={width} height={height} alt={alt} />
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
