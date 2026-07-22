import { useState, type ComponentProps } from 'react'
import { signInWithPassword, signUp } from '../../lib/auth/actions'
import './auth.css'

export function AuthScreen({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isSignUp = mode === 'sign-up'
  const submit: NonNullable<ComponentProps<'form'>['onSubmit']> = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    const response = isSignUp ? await signUp(email, password) : await signInWithPassword(email, password)
    setMessage(response.error ?? (isSignUp ? 'Cek email Anda untuk mengonfirmasi akun.' : 'Masuk berhasil.'))
    setIsSubmitting(false)
  }
  return <main className="auth-page"><a className="auth-brand" href="/app"><span>b</span>buat<br />invoice</a><section className="auth-card"><p className="kicker">{isSignUp ? 'Mulai sekarang' : 'Selamat datang kembali'}</p><h1>{isSignUp ? 'Buat ruang kerja.' : 'Masuk ke ruang kerja.'}</h1><p>{isSignUp ? 'Setiap akun baru akan memiliki organisasi invoice sendiri.' : 'Gunakan akun Supabase Anda untuk melanjutkan.'}</p><form onSubmit={submit}><label><span>Email</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label><span>Kata sandi</span><input required minLength={6} type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label><button disabled={isSubmitting} type="submit">{isSubmitting ? 'Memproses…' : isSignUp ? 'Buat akun' : 'Masuk'}</button></form>{message && <p className="auth-message" role="status">{message}</p>}<p className="auth-switch">{isSignUp ? 'Sudah punya akun?' : 'Belum punya akun?'} <a href={isSignUp ? '/masuk' : '/daftar'}>{isSignUp ? 'Masuk' : 'Daftar'}</a></p><small>Tanpa kredensial Supabase, aplikasi tetap tersedia dalam mode demo lokal di <a href="/app">/app</a>.</small></section></main>
}
