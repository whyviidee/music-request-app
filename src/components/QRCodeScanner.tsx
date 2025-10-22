import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Button } from './ui/button'
import { Modal } from './ui/modal'
import { X, Camera } from 'lucide-react'

interface QRCodeScannerProps {
  onScanSuccess: (decodedText: string) => void
  onClose: () => void
}

export function QRCodeScanner({ onScanSuccess, onClose }: QRCodeScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState<string>('')
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const qrCodeRegionId = 'qr-reader'

  useEffect(() => {
    let mounted = true
    
    const initScanner = async () => {
      if (mounted) {
        await startScanner()
      }
    }
    
    initScanner()
    
    return () => {
      mounted = false
      stopScanner()
    }
  }, [])

  const startScanner = async () => {
    try {
      // Prevent double initialization
      if (scannerRef.current) {
        return
      }

      setError('')
      setIsScanning(true)

      // Initialize scanner
      scannerRef.current = new Html5Qrcode(qrCodeRegionId)

      // Start scanning
      await scannerRef.current.start(
        { facingMode: 'environment' }, // Use back camera on mobile
        {
          fps: 10, // Frames per second
          qrbox: { width: 250, height: 250 }, // Scanning box size
        },
        (decodedText) => {
          // Success callback
          onScanSuccess(decodedText)
          stopScanner()
        },
        (errorMessage) => {
          // Error callback (called frequently, so we don't show all errors)
          // Just keep scanning silently
        }
      )
    } catch (err: any) {
      console.error('❌ Scanner error:', err)
      setError(err.message || 'Failed to start camera. Please check permissions.')
      setIsScanning(false)
    }
  }

  const stopScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop()
        scannerRef.current.clear()
      }
      setIsScanning(false)
    } catch (err) {
      console.error('Error stopping scanner:', err)
    }
  }

  const handleClose = () => {
    stopScanner()
    onClose()
  }

  return (
    <Modal isOpen={true} onClose={handleClose}>
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Camera className="w-6 h-6 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-800">Scan QR Code</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Scanner Area */}
        <div className="bg-white rounded-xl overflow-hidden border-2 border-gray-200">
          <div id={qrCodeRegionId} className="w-full" />
        </div>

        {/* Instructions */}
        <div className="mt-4 text-center space-y-2">
          {isScanning ? (
            <>
              <p className="text-sm text-gray-700 font-medium">
                📸 Point camera at QR code
              </p>
              <p className="text-xs text-gray-500">
                The code will be scanned automatically
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-500">
              Initializing camera...
            </p>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">⚠️ {error}</p>
            <p className="text-xs text-red-600 mt-1">
              Make sure to allow camera access in your browser.
            </p>
          </div>
        )}

        {/* Cancel Button */}
        <div className="mt-4">
          <Button
            onClick={handleClose}
            variant="outline"
            className="w-full"
          >
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  )
}

