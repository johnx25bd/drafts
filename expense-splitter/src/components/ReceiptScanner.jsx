import { useState, useRef, useCallback } from 'react'
import { getSettings, PEOPLE } from '../db'

export default function ReceiptScanner({ onResult, onCancel }) {
  const [step, setStep] = useState('camera') // camera | processing | error
  const [error, setError] = useState('')
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch (err) {
      setError('Camera access denied. Please allow camera access in your browser settings.')
      setStep('error')
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
  }, [])

  // Start camera when component mounts
  useState(() => { startCamera() })

  const captureAndProcess = async () => {
    const settings = getSettings()
    if (!settings.aiApiKey) {
      alert('Please add an AI API key in Settings to use receipt scanning.')
      stopCamera()
      onCancel()
      return
    }

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    // Capture frame to canvas
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0)

    // Convert to base64 (no photo saved to device!)
    const imageData = canvas.toDataURL('image/jpeg', 0.8)
    const base64 = imageData.split(',')[1]

    stopCamera()
    setStep('processing')

    try {
      const parsed = await parseReceiptWithAI(base64, settings.aiApiKey)
      onResult(parsed)
    } catch (err) {
      console.error('Receipt parsing failed:', err)
      setError('Failed to read receipt: ' + err.message)
      setStep('error')
    }
  }

  const handleCancel = () => {
    stopCamera()
    onCancel()
  }

  if (step === 'processing') {
    return (
      <div className="text-center py-16">
        <div className="text-4xl mb-4 animate-spin">⏳</div>
        <h2 className="text-lg font-semibold text-slate-700 mb-2">Reading receipt...</h2>
        <p className="text-slate-400 text-sm">AI is extracting items and amounts</p>
      </div>
    )
  }

  if (step === 'error') {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="text-lg font-semibold text-slate-700 mb-2">Oops</h2>
        <p className="text-slate-400 text-sm mb-6">{error}</p>
        <button
          onClick={handleCancel}
          className="px-6 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-medium"
        >
          Go back
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-700 text-center">Scan Receipt</h2>
      <p className="text-slate-400 text-sm text-center">Point camera at the receipt. Photo won't be saved.</p>

      {/* Camera preview */}
      <div className="relative rounded-xl overflow-hidden bg-black aspect-[3/4]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
        />
        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleCancel}
          className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl text-sm font-medium"
        >
          Cancel
        </button>
        <button
          onClick={captureAndProcess}
          className="flex-1 py-3 bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-md"
        >
          📸 Capture
        </button>
      </div>
    </div>
  )
}

async function parseReceiptWithAI(base64Image, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/jpeg', data: base64Image },
          },
          {
            type: 'text',
            text: `Extract items and prices from this receipt. The people splitting expenses are: Frog, John, Jessie.

Return JSON only (no markdown) with this structure:
{
  "description": "store/restaurant name if visible",
  "items": [
    { "description": "item name", "amount": 12.50, "split_among": ["Frog", "John", "Jessie"] }
  ]
}

Include all line items with their prices. Put tax and tip as separate items if visible. Default split_among to all three people. Amounts should be numbers, not strings.`
          }
        ],
      }],
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`API error: ${response.status} - ${err}`)
  }

  const data = await response.json()
  const content = data.content?.[0]?.text
  if (!content) throw new Error('No response from AI')

  return JSON.parse(content)
}
