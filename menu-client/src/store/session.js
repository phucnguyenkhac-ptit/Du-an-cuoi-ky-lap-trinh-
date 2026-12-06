import { create } from "zustand"

export const useSession = create(() => ({ account: null }))

export async function refreshSession() {
  const response = await fetch("/api/auth/me", { cache: "no-store" })
  if (response.status !== 401 && !response.ok) throw new Error("Chưa tải được thông tin đăng nhập.")
  const account = response.status === 401 ? null : (await response.json()).user
  useSession.setState({ account })
}
