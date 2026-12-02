import { useState } from 'react'
import { useForm } from 'react-hook-form'
import {
  Building2,
  FileCheck2,
  Bell,
  Database,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Save,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useApp } from '../../context/AppContext.jsx'
import { Button, Card, FormField, PageHeading, SectionLabel } from '../../components/common/UI.jsx'
import { downloadBlob } from '../../utils/format.js'
import { validateRelationships } from '../../services/demoStore.js'

export default function Settings() {
  const { data, user, mutate, confirm, reset } = useApp()
  const [tab, setTab] = useState('Workspace')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ values: data.settings })
  const save = (values) =>
    mutate((d) => ({ ...d, settings: { ...d.settings, ...values } }), 'Workspace preferences saved')
  const restore = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (file.size > 5000000) return toast.error('Choose a demo backup smaller than 5 MB.')
    try {
      const parsed = JSON.parse(await file.text())
      if (
        parsed.version !== 1 ||
        Object.keys(data).some((k) => Array.isArray(data[k]) && !Array.isArray(parsed[k])) ||
        !parsed.settings?.name
      )
        throw new Error('This is not a compatible Plabs demo backup.')
      if (validateRelationships(parsed).length)
        throw new Error('The backup contains broken record links.')
      if (
        await confirm({
          title: 'Restore this demo backup?',
          message:
            'This replaces the current fictional records in this browser with the selected backup.',
          danger: false,
        })
      )
        mutate(() => parsed, 'Demo backup restored')
    } catch (error) {
      toast.error(error.message || 'Unable to read this backup.')
    }
  }
  const tabs = [
    { name: 'Workspace', icon: Building2 },
    { name: 'Reports', icon: FileCheck2 },
    { name: 'Notifications', icon: Bell },
    { name: 'Demo data', icon: Database },
  ]
  return (
    <>
      <PageHeading
        eyebrow="MAKE ROOM FOR YOUR WAY OF WORKING"
        title="Workspace settings"
        description="The small preferences that make your workspace feel like yours."
      />
      <div className="settings-layout">
        <aside className="settings-navigation">
          {tabs.map(({ name, icon: Icon }) => (
            <button
              className={tab === name ? 'active' : ''}
              key={name}
              onClick={() => setTab(name)}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
          <div className="settings-account">
            <ShieldCheck size={22} />
            <strong>Demo workspace</strong>
            <p>{user.email}</p>
            <span>Fixed demo password: Admin@123</span>
          </div>
        </aside>
        <div>
          <Card
            title={
              tab === 'Workspace'
                ? 'Laboratory identity'
                : tab === 'Reports'
                  ? 'A clearer report, your way'
                  : tab === 'Notifications'
                    ? 'Stay in the loop'
                    : 'Your demo, your data'
            }
            subtitle={
              tab === 'Workspace'
                ? 'Used across your workspace and demo PDF documents.'
                : tab === 'Reports'
                  ? 'All reports always carry the required demo data label.'
                  : tab === 'Notifications'
                    ? 'Local preferences for this demonstration.'
                    : 'Everything is stored locally in this browser.'
            }
          >
            <div className="settings-card-body">
              {tab === 'Demo data' ? (
                <div className="data-settings">
                  <div>
                    <div>
                      <Download size={22} />
                      <h3>Export your demo workspace</h3>
                      <p>Download a JSON backup of all fictional records and preferences.</p>
                    </div>
                    <Button
                      variant="secondary"
                      icon={Download}
                      onClick={() =>
                        downloadBlob(
                          new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
                          'plabs-demo-backup.json',
                        )
                      }
                    >
                      Export backup
                    </Button>
                  </div>
                  <div>
                    <div>
                      <Upload size={22} />
                      <h3>Restore a demo backup</h3>
                      <p>Import a previously exported Plabs JSON file.</p>
                    </div>
                    <label className="btn btn-secondary">
                      <Upload size={17} />
                      Import backup
                      <input
                        type="file"
                        accept="application/json,.json"
                        onChange={restore}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div className="reset-data-section">
                    <div>
                      <RotateCcw size={22} />
                      <h3>A fresh start</h3>
                      <p>
                        Restore the original fictional patients, bookings and laboratory records.
                      </p>
                    </div>
                    <Button
                      variant="danger"
                      icon={RotateCcw}
                      onClick={async () => {
                        if (
                          await confirm({
                            title: 'Restore original demo data?',
                            message:
                              'This will replace every local change with the original fictional dataset.',
                            danger: false,
                          })
                        )
                          reset()
                      }}
                    >
                      Reset demo data
                    </Button>
                  </div>
                  <div className="info-banner">
                    <ShieldCheck size={18} />
                    No real authentication, payments, medical records or external messaging services
                    are connected.
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit(save)}>
                  {tab === 'Workspace' && (
                    <>
                      <div className="form-grid">
                        <SectionLabel>Laboratory details</SectionLabel>
                        <FormField
                          label="Laboratory name"
                          name="name"
                          required
                          register={register}
                          errors={errors}
                          className="span-2"
                        />
                        <FormField
                          label="Email address"
                          name="email"
                          type="email"
                          required
                          register={register}
                          errors={errors}
                        />
                        <FormField
                          label="Phone"
                          name="phone"
                          type="tel"
                          required
                          register={register}
                          errors={errors}
                        />
                        <FormField
                          label="Laboratory address"
                          name="address"
                          type="textarea"
                          required
                          register={register}
                          errors={errors}
                          className="span-2"
                        />
                        <FormField
                          label="Demo registration number"
                          name="registration"
                          register={register}
                        />
                        <FormField label="Currency">
                          <input readOnly value="Indian Rupee (INR)" aria-label="Currency" />
                        </FormField>
                        {user.role === 'super-admin' && (
                          <FormField
                            label="Platform name"
                            name="platformName"
                            register={register}
                          />
                        )}
                      </div>
                    </>
                  )}
                  {tab === 'Reports' && (
                    <div className="form-grid">
                      <FormField
                        label="Additional report footer"
                        name="reportFooter"
                        type="textarea"
                        className="span-2"
                        register={register}
                      />
                      <div className="info-banner span-2">
                        <FileCheck2 size={20} />
                        <span>
                          “DEMO DATA · NOT VALID FOR MEDICAL DIAGNOSIS” remains on every report and
                          PDF, regardless of custom footer text.
                        </span>
                      </div>
                      <div className="span-2 body-copy">
                        <h3>Approval workflow</h3>
                        <p>
                          Draft → Pending verification → Explicit approval by the simulated
                          Pathologist → Delivered.
                        </p>
                        <p>
                          Reports are never automatically approved. Switch the demo staff role in
                          your profile menu to explore permissions.
                        </p>
                      </div>
                    </div>
                  )}
                  {tab === 'Notifications' && (
                    <div className="preference-toggles">
                      {[
                        [
                          'emailNotifications',
                          'Workspace notifications',
                          'Show local updates in the notification centre.',
                        ],
                        [
                          'lowStockAlerts',
                          'Low stock reminders',
                          'Keep inventory reminders enabled in your demo preferences.',
                        ],
                        [
                          'bookingReminders',
                          'Booking reminders',
                          'Save your preference for collection and booking updates.',
                        ],
                      ].map(([name, title, description]) => (
                        <label key={name}>
                          <span>
                            <strong>{title}</strong>
                            <small>{description}</small>
                          </span>
                          <input type="checkbox" className="toggle-input" {...register(name)} />
                        </label>
                      ))}
                      <div className="info-banner">
                        <Bell size={18} />
                        These preferences are local. No emails, SMS or WhatsApp messages are sent.
                      </div>
                    </div>
                  )}
                  <div className="form-footer">
                    <Button type="submit" icon={Save}>
                      Save preferences
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
