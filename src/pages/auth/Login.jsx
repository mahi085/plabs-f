import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Activity,
  Check,
  FlaskConical,
  Building2,
} from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'
import { Button, Logo, Modal, FormField } from '../../components/common/UI.jsx'

export default function Login() {
  const { user, login } = useApp()
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [forgot, setForgot] = useState(false)
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '', remember: true } })
  if (user) return <Navigate to={`/${user.role}/dashboard`} replace />
  const autofill = (role) => {
    setValue('email', role === 'admin' ? 'admin@citylab.com' : 'superadmin@labdemo.com')
    setValue('password', 'Admin@123')
  }
  const submit = (values) => {
    const role = login(values.email.trim(), values.password, values.remember)
    if (role) navigate(`/${role}/dashboard`)
    else
      setError('root', {
        message: 'These credentials don’t match a demo account. Choose a demo role below.',
      })
  }
  return (
    <div className="auth-layout">
      <aside className="auth-story">
        <Logo light />
        <div className="auth-story-body">
          <span className="auth-kicker">
            <span />
            THE CONNECTED LABORATORY
          </span>
          <h1>
            A healthier way
            <br />
            to run your lab<span>.</span>
          </h1>
          <p>
            From the first sample to the final report.
            <br />A little less admin. A lot more care.
          </p>
          <div className="auth-visual">
            <div className="auth-orbit orbit-one" />
            <div className="auth-orbit orbit-two" />
            <div className="auth-visual-center">
              <FlaskConical size={66} strokeWidth={1.3} />
              <span className="visual-cross">+</span>
            </div>
            <div className="floating-card card-sample">
              <span className="floating-icon">
                <Check size={18} />
              </span>
              <div>
                <strong>Sample received</strong>
                <small>Every step, connected.</small>
              </div>
            </div>
            <div className="floating-card card-report">
              <span className="floating-icon">
                <Activity size={19} />
              </span>
              <div>
                <strong>Clarity in every result</strong>
                <small>Built around your workflow.</small>
              </div>
            </div>
          </div>
          <div className="auth-benefits">
            <span>
              <ShieldCheck size={17} />
              Thoughtfully organized
            </span>
            <span>
              <Building2 size={17} />
              Made for growing labs
            </span>
          </div>
        </div>
        <footer>
          YOUR WORKSPACE FOR BETTER CARE<span>© {new Date().getFullYear()} Plabs</span>
        </footer>
      </aside>
      <main className="auth-main">
        <div className="auth-top">
          <span className="demo-pill">INTERACTIVE DEMO</span>
          <span>Made for your everyday.</span>
        </div>
        <div className="login-content">
          <div className="login-welcome-icon">
            <LockKeyhole size={23} />
          </div>
          <span className="eyebrow">WELCOME TO PLABS</span>
          <h2>Your lab. In good hands.</h2>
          <p>Sign in to your laboratory workspace.</p>
          <form onSubmit={handleSubmit(submit)} className="login-form">
            <FormField
              label="Email address"
              name="email"
              type="email"
              required
              register={register}
              errors={errors}
              placeholder="you@laboratory.com"
              autoComplete="username"
            />
            <div className="password-field">
              <FormField
                label="Password"
                name="password"
                type={visible ? 'text' : 'password'}
                required
                register={register}
                errors={errors}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              <button
                type="button"
                aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="login-options">
              <label>
                <input type="checkbox" {...register('remember')} />
                Remember me
              </label>
              <button type="button" className="text-button" onClick={() => setForgot(true)}>
                Forgot password?
              </button>
            </div>
            {errors.root && (
              <p role="alert" className="form-alert">
                {errors.root.message}
              </p>
            )}
            <Button type="submit" disabled={isSubmitting} className="login-submit">
              Sign in to workspace
            </Button>
          </form>
          <div className="demo-accounts">
            <div className="demo-heading">
              <FlaskConical size={16} />
              <strong>Take a look around</strong>
              <span>Choose a demo account</span>
            </div>
            <div className="demo-account-buttons">
              <button onClick={() => autofill('admin')}>
                <Building2 size={19} />
                <span>
                  <strong>Lab Admin</strong>
                  <small>Manage your laboratory</small>
                </span>
                <span className="account-badge">Try demo</span>
              </button>
              <button onClick={() => autofill('super-admin')}>
                <ShieldCheck size={19} />
                <span>
                  <strong>Super Admin</strong>
                  <small>Manage the platform</small>
                </span>
                <span className="account-badge">Try demo</span>
              </button>
            </div>
            <p>
              Demo password: <code>Admin@123</code>
              <br />
              <span>admin@citylab.com · superadmin@labdemo.com</span>
            </p>
          </div>
          <p className="auth-note">
            <ShieldCheck size={14} />
            Fictional data. Saved only in your browser.
          </p>
        </div>
        <footer className="auth-footer">
          Thoughtfully built for the people behind better health.
        </footer>
      </main>
      {forgot && (
        <Modal
          title="Access your demo account"
          onClose={() => setForgot(false)}
          description="This is a local frontend demonstration."
        >
          <p className="body-copy">
            Both demo accounts use <strong>Admin@123</strong>. There is no email service or password
            reset server.
          </p>
          <div className="modal-inline-actions">
            <Button
              onClick={() => {
                autofill('admin')
                setForgot(false)
              }}
            >
              Use Lab Admin account
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                autofill('super-admin')
                setForgot(false)
              }}
            >
              Use Super Admin account
            </Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
