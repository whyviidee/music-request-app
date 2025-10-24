import { X, Download, Copy } from 'lucide-react'
import QRCode from 'react-qr-code'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'
import type { Event } from '@/types'

interface QRCodeModalProps {
  event: Event
  onClose: () => void
}

export function QRCodeModal({ event, onClose }: QRCodeModalProps) {
  const eventLink = `${window.location.origin}/e/${event.access_code}`

  const handleDownloadQR = () => {
    const svg = document.getElementById('modal-qr-code-svg')
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    canvas.width = 512
    canvas.height = 512

    img.onload = () => {
      ctx!.fillStyle = 'white'
      ctx!.fillRect(0, 0, 512, 512)
      ctx!.drawImage(img, 0, 0, 512, 512)
      
      const link = document.createElement('a')
      link.download = `${event.name.replace(/\s/g, '-')}-QR.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(eventLink)
    alert('Link copied!')
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(event.access_code)
    alert('Code copied!')
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <Card 
        className="backdrop-blur-xl bg-white/40 border-white/40 shadow-2xl max-w-lg w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <CardContent className="pt-6 pb-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-800">{event.name}</h3>
              <p className="text-sm text-gray-600">{event.venue}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/40 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 theme-text-medium-contrast" />
            </button>
          </div>

          {/* Access Code */}
          <div className="text-center p-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl mb-6">
            <p className="text-white text-sm font-medium mb-1">Access Code</p>
            <p className="text-white text-4xl font-bold tracking-wider">
              {event.access_code}
            </p>
          </div>

          {/* QR Code */}
          <div className="bg-white rounded-xl p-6 mb-6 text-center">
            <div className="w-64 h-64 mx-auto mb-4 flex items-center justify-center">
              <QRCode
                id="modal-qr-code-svg"
                value={eventLink}
                size={256}
                level="H"
                className="w-full h-full"
              />
            </div>
            <p className="text-sm text-gray-600 font-medium">Scan to join!</p>
            <p className="text-xs text-gray-500 mt-1 break-all">{eventLink}</p>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <Button
              onClick={handleCopyCode}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Code
            </Button>
            <Button
              onClick={handleCopyLink}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Link
            </Button>
            <Button
              onClick={handleDownloadQR}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              QR
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

