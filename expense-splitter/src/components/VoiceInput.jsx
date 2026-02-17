import { useState, useRef, useEffect } from 'react'

const SpeechRecognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition)
  : null

export default function VoiceInput({ onResult, onCancel }) {
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [supported, setSupported] = useState(true)
  const recognitionRef = useRef(null)

  useEffect(() => {
    if (!SpeechRecognition) {
      setSupported(false)
    }
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [])

  const startListening = () => {
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onresult = (event) => {
      let text = ''
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript
      }
      setTranscript(text)
    }

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error)
      if (event.error === 'not-allowed') {
        alert('Microphone access denied. Please allow microphone access in your browser settings.')
      }
      setListening(false)
    }

    recognition.onend = () => {
      setListening(false)
    }

    recognitionRef.current = recognition
    recognition.start()
    setListening(true)
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    setListening(false)
  }

  const handleDone = () => {
    stopListening()
    if (transcript.trim()) {
      onResult(transcript.trim())
    } else {
      onCancel()
    }
  }

  if (!supported) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🎤</div>
        <h2 className="text-lg font-semibold text-slate-700 mb-2">Voice not supported</h2>
        <p className="text-slate-400 text-sm mb-6">Your browser doesn't support speech recognition. Try Chrome on Android or Safari on iOS.</p>
        <button
          onClick={onCancel}
          className="px-6 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-medium"
        >
          Go back
        </button>
      </div>
    )
  }

  return (
    <div className="text-center py-8 space-y-6">
      <h2 className="text-lg font-semibold text-slate-700">Voice Input</h2>
      <p className="text-slate-400 text-sm">
        Try: "John paid $30 at the restaurant, burrito $11 for Frog, tacos $7 for John"
      </p>

      {/* Mic button */}
      <div className="flex justify-center">
        <button
          onClick={listening ? stopListening : startListening}
          className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl transition-all ${
            listening
              ? 'bg-red-500 text-white recording-pulse shadow-lg'
              : 'bg-indigo-500 text-white hover:bg-indigo-600 shadow-md'
          }`}
        >
          {listening ? '■' : '🎤'}
        </button>
      </div>

      <p className="text-xs text-slate-400">
        {listening ? 'Listening... tap to stop' : 'Tap to start speaking'}
      </p>

      {/* Transcript */}
      {transcript && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-left">
          <div className="text-xs text-slate-400 mb-1 font-medium">Transcript:</div>
          <p className="text-sm text-slate-700">{transcript}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl text-sm font-medium"
        >
          Cancel
        </button>
        {transcript && (
          <button
            onClick={handleDone}
            className="flex-1 py-3 bg-indigo-500 text-white rounded-xl text-sm font-semibold shadow-md"
          >
            Use this
          </button>
        )}
      </div>
    </div>
  )
}
