import { DEMO_ACCOUNTS, useDemoSession } from "../store/demoSession.temp.js"

// BẢN TẠM: chọn tài khoản demo để thử phần pickup. Xóa khi nhóm có trang đăng nhập thật.
export default function DemoAccountBar() {
  const account = useDemoSession(state => state.account)
  const signIn = useDemoSession(state => state.signIn)
  const signOut = useDemoSession(state => state.signOut)

  return (
    <div className="demo-bar" role="group" aria-label="Tài khoản demo">
      <span className="demo-bar__label">Tài khoản demo (tạm):</span>
      {DEMO_ACCOUNTS.map(item => {
        const on = account?.token === item.token
        return (
          <button key={item.token} type="button" aria-pressed={on}
                  className={`demo-bar__btn${on ? " demo-bar__btn--on" : ""}`}
                  onClick={() => signIn(item.token)}>
            {item.label}
          </button>
        )
      })}
      {account
        ? <button type="button" className="demo-bar__btn" onClick={signOut}>Thoát</button>
        : <span className="demo-bar__hint">Chưa chọn tài khoản</span>}
    </div>
  )
}