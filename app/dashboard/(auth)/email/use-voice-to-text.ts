'use client'

import { useCallback, useRef, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'

function getSR(): any {
  if (typeof window === 'undefined') return null
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null
}

const subscribe = () => () => {}
const getSnapshot = () => !!getSR()
const getServerSnapshot = () => false

interface UseVoiceToTextOptions {
  lang?: string
  onResult?: (transcript: string) => void
}

export function useVoiceToText({
  lang = 'en-US',
  onResult,
}: UseVoiceToTextOptions = {}) {
  const [isListening, setIsListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const recognitionRef = useRef<any>(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  // Track accumulated text so stop() can commit whatever we have
  const accumulatedRef = useRef('')
  const interimRef = useRef('')
  // Audio analysis refs
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const isSupported = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const cleanupAudio = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    audioCtxRef.current?.close().catch(() => {})
    audioCtxRef.current = null
    setAnalyser(null)
  }, [])

  const stop = useCallback(() => {
    const recognition = recognitionRef.current
    recognitionRef.current = null

    if (recognition) {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
      recognition.abort()
    }

    // Commit whatever text we captured (final + any pending interim)
    const text = (accumulatedRef.current + (interimRef.current ? ' ' + interimRef.current : '')).trim()
    if (text) {
      onResultRef.current?.(text)
    }

    accumulatedRef.current = ''
    interimRef.current = ''
    setIsListening(false)
    setInterim('')
    cleanupAudio()
  }, [cleanupAudio])

  const start = useCallback(async () => {
    const SR = getSR()
    if (!SR) {
      toast.error('Speech Recognition not supported in this browser')
      return
    }

    // Clean up previous
    if (recognitionRef.current) {
      recognitionRef.current.abort()
      recognitionRef.current = null
    }
    cleanupAudio()

    accumulatedRef.current = ''
    interimRef.current = ''

    // Set up audio analysis for waveform
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const ctx = new AudioContext()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyserNode = ctx.createAnalyser()
      analyserNode.fftSize = 64
      analyserNode.smoothingTimeConstant = 0.6
      source.connect(analyserNode)
      setAnalyser(analyserNode)
    } catch {
      // Audio analysis not available, voice recognition can still work
    }

    const recognition = new SR()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event: any) => {
      let finalText = ''
      let currentInterim = ''

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          finalText += result[0].transcript + ' '
        } else {
          currentInterim += result[0].transcript
        }
      }

      // Accumulate all final results
      if (finalText.trim()) {
        accumulatedRef.current = finalText.trim()
      }
      interimRef.current = currentInterim
      setInterim(currentInterim)
    }

    recognition.onerror = (event: any) => {
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Allow it in browser settings.')
      } else if (event.error === 'no-speech') {
        toast.info('No speech detected. Try again.')
      } else if (event.error !== 'aborted') {
        toast.error('Voice recognition error')
      }
      recognitionRef.current = null
      accumulatedRef.current = ''
      interimRef.current = ''
      setIsListening(false)
      setInterim('')
      cleanupAudio()
    }

    recognition.onend = () => {
      // Auto-restart only if we haven't called stop()
      if (recognitionRef.current) {
        try { recognition.start() } catch { /* ignore */ }
      }
    }

    recognitionRef.current = recognition

    try {
      recognition.start()
      setIsListening(true)
    } catch {
      toast.error('Could not start voice recognition')
      recognitionRef.current = null
      setIsListening(false)
      cleanupAudio()
    }
  }, [lang, cleanupAudio])

  return { isListening, isSupported, interim, analyser, start, stop }
}
