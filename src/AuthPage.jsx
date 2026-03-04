import { useState } from "react"
import { supabase } from "./supabaseClient"

export default function AuthPage() {

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function login() {
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) setError(error.message)

    setLoading(false)
  }

  async function signup() {
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signUp({
      email,
      password
    })

    if (error) setError(error.message)

    setLoading(false)
  }

  return (
    <div style={{padding:40,maxWidth:400,margin:"auto"}}>
      <h2>Finance Tracker</h2>

      <input
        placeholder="Email"
        value={email}
        onChange={(e)=>setEmail(e.target.value)}
        style={{width:"100%",marginBottom:10,padding:10}}
      />

      <input
        placeholder="Password"
        type="password"
        value={password}
        onChange={(e)=>setPassword(e.target.value)}
        style={{width:"100%",marginBottom:10,padding:10}}
      />

      <button onClick={login} style={{width:"100%",padding:10,marginBottom:10}}>
        Login
      </button>

      <button onClick={signup} style={{width:"100%",padding:10}}>
        Create Account
      </button>

      {loading && <p>Loading...</p>}
      {error && <p style={{color:"red"}}>{error}</p>}
    </div>
  )
}