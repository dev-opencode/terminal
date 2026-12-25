import { useEffect, useRef, useState } from 'react'
import { Terminal } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'

export default function App() {
  const container = useRef(null)
  const connection = useRef(null)
  const terminal = useRef(null)
  const [status, setStatus] = useState('Connecting...')

  useEffect(() => {
    let active = true
    const term = new Terminal({
      cols: 80,
      rows: 24,
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'monospace',
      theme: {
        background: '#101010',
        foreground: '#eeeeee',
        cursor: '#22c55e',
      },
    })

    term.open(container.current)
    terminal.current = term

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(
      `${protocol}//${location.host}/terminal`
    )
    connection.current = socket

    socket.onopen = () => {
      if (!active) return
      setStatus('Connected')
      term.focus()
    }

    socket.onmessage = (event) => {
      if (active) term.write(event.data)
    }

    socket.onclose = () => {
      if (!active) return
      setStatus('Disconnected — tekan Reload')
      term.writeln('\r\n[Connection closed]')
    }

    socket.onerror = () => {
      if (active) setStatus('Connection error')
    }

    const input = term.onData((data) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(data)
      }
    })

    return () => {
      active = false
      input.dispose()
      socket.close()
      term.dispose()
      connection.current = null
      terminal.current = null
    }
  }, [])

  function sendKey(value) {
    const socket = connection.current
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(value)
      terminal.current?.focus()
    }
  }

  return (
    <main>
      <header>
        <strong>My Terminal</strong>
        <span>{status}</span>
      </header>

      <nav>
        <button onClick={() => sendKey('\x03')}>Ctrl+C</button>
        <button onClick={() => sendKey('\t')}>Tab</button>
        <button onClick={() => sendKey('\x1b[A')}>↑</button>
        <button onClick={() => sendKey('\x1b[B')}>↓</button>
        <button onClick={() => location.reload()}>Reload</button>
      </nav>

      <section className="terminal-scroll">
        <div ref={container} />
      </section>
    </main>
  )
}
