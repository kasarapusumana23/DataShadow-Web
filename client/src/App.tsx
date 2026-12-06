
import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Profile = {
  fullName: string
  email: string
  nationalId: string
  dateOfBirth: string
  postalCode: string
  annualIncome: string
  monthlyDebt: string
  heightCm: string
  weightKg: string
  restingHeartRate: string
  conditions: string
  weeklyActiveMinutes: string
  gender: string
}

type DerivedPayload = {
  ageBracket: string
  bmiCategory: string
  debtToIncomeBand: string
  coarseRegion: string
  cardioMetabolicRisk: number
}

const initialProfile: Profile = {
  fullName: 'Priya Raman',
  email: 'priya.raman@example.com',
  nationalId: 'AB12 3456 7890',
  dateOfBirth: '1988-04-17',
  postalCode: '560034',
  annualIncome: '1850000',
  monthlyDebt: '42000',
  heightCm: '162',
  weightKg: '71',
  restingHeartRate: '82',
  conditions: 'None',
  weeklyActiveMinutes: '120',
  gender: 'Female',
}

const fieldLabels: Record<keyof Profile, string> = {
  fullName: 'Full name',
  email: 'Email',
  nationalId: 'National ID',
  dateOfBirth: 'Date of birth',
  postalCode: 'Postal code',
  annualIncome: 'Annual income',
  monthlyDebt: 'Monthly debt',
  heightCm: 'Height (cm)',
  weightKg: 'Weight (kg)',
  restingHeartRate: 'Resting heart rate',
  conditions: 'Medical conditions',
  weeklyActiveMinutes: 'Weekly active minutes',
  gender: 'Gender',
}

const classifications: Record<keyof Profile, string> = {
  fullName: 'direct-identifier',
  email: 'direct-identifier',
  nationalId: 'direct-identifier',
  dateOfBirth: 'quasi-identifier',
  postalCode: 'quasi-identifier',
  annualIncome: 'financial',
  monthlyDebt: 'financial',
  heightCm: 'health',
  weightKg: 'health',
  restingHeartRate: 'health',
  conditions: 'health',
  weeklyActiveMinutes: 'behavioral',
  gender: 'quasi-identifier',
}

const fieldKeys = Object.keys(fieldLabels) as (keyof Profile)[]

const byteSize = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length

const formatBytes = (bytes: number) =>
  bytes >= 1024
    ? `${(bytes / 1024).toFixed(2)} KB`
    : `${bytes} B`

function getAge(dateOfBirth: string) {
  if (!dateOfBirth) return 0

  const birth = new Date(dateOfBirth)
  if (Number.isNaN(birth.getTime())) return 0

  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()

  const beforeBirthday =
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate())

  if (beforeBirthday) age--
  return Math.max(0, age)
}

function getAgeBracket(age: number) {
  if (age < 20) return 'Under 20'
  if (age < 30) return '20–29'
  if (age < 40) return '30–39'
  if (age < 50) return '40–49'
  if (age < 60) return '50–59'
  return '60+'
}

function getBmiCategory(height: number, weight: number) {
  if (height <= 0 || weight <= 0) return 'Unavailable'

  const bmi = weight / ((height / 100) ** 2)

  if (bmi < 18.5) return 'Underweight'
  if (bmi < 25) return 'Normal'
  if (bmi < 30) return 'Overweight'
  return 'Obesity'
}

function getDebtBand(income: number, debt: number) {
  if (income <= 0) return 'Unavailable'

  const ratio = (debt * 12 / income) * 100

  if (ratio < 20) return 'Low'
  if (ratio < 40) return 'Moderate'
  return 'High'
}

function getRiskScore(
  heartRate: number,
  bmiCategory: string,
  conditions: string,
  activity: number,
) {
  let score = 20

  if (heartRate > 90) score += 20
  else if (heartRate > 80) score += 10

  if (bmiCategory === 'Obesity') score += 25
  else if (bmiCategory === 'Overweight') score += 12

  if (conditions.trim().toLowerCase() !== 'none' && conditions.trim()) {
    score += 20
  }

  if (activity < 60) score += 15
  else if (activity < 150) score += 8

  return Math.min(100, score)
}

function getCoarseRegion(postalCode: string) {
  const digits = postalCode.replace(/\D/g, '')
  return digits.length >= 3 ? `${digits.slice(0, 3)}***` : 'Unknown'
}

function getSensitiveLevel(type: string) {
  if (type === 'direct-identifier') return 4
  if (type === 'health') return 4
  if (type === 'financial') return 3
  if (type === 'quasi-identifier') return 2
  return 3
}

function App() {
  const [profile, setProfile] = useState<Profile>(initialProfile)
  const [offline, setOffline] = useState(false)
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine)
  const isOffline = offline || !browserOnline

  useEffect(() => {
    const updateConnectivity = () => setBrowserOnline(navigator.onLine)
    window.addEventListener('online', updateConnectivity)
    window.addEventListener('offline', updateConnectivity)
    updateConnectivity()
    return () => {
      window.removeEventListener('online', updateConnectivity)
      window.removeEventListener('offline', updateConnectivity)
    }
  }, [])
  const [payload, setPayload] = useState<DerivedPayload | null>(null)
  const [result, setResult] = useState<{
    percentile: number
    recommendation: string
    status: string
  } | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')

  const rawBytes = useMemo(() => byteSize(profile), [profile])

  const remotePayload = payload ? { cardioMetabolicRisk: payload.cardioMetabolicRisk } : null
  const derivedBytes = remotePayload ? byteSize(remotePayload) : 0

  const savings = payload
    ? Math.max(0, Math.round((1 - derivedBytes / rawBytes) * 100))
    : 0

  const updateField = (key: keyof Profile, value: string) => {
    setProfile((previous) => ({ ...previous, [key]: value }))
    setPayload(null)
    setResult(null)
    setError('')
  }

  const runPipeline = async () => {
    if (running) return

    setRunning(true)
    setError('')
    setPayload(null)
    setResult(null)
    setLogs([])

    const audit: string[] = []

    try {
      audit.push('Pipeline started')
      audit.push('Raw profile processed inside browser')

      const age = getAge(profile.dateOfBirth)
      const height = Number(profile.heightCm)
      const weight = Number(profile.weightKg)
      const income = Number(profile.annualIncome)
      const debt = Number(profile.monthlyDebt)
      const heartRate = Number(profile.restingHeartRate)
      const activity = Number(profile.weeklyActiveMinutes)

      const bmiCategory = getBmiCategory(height, weight)

      const classifiedFields = fieldKeys.map((field) => ({
        field,
        type: classifications[field],
        level: getSensitiveLevel(classifications[field]),
      }))
      audit.push(`${classifiedFields.length} sensitive fields classified on device`)
      audit.push(`Highest sensitivity level: ${Math.max(...classifiedFields.map(item => item.level))}/4`)
      audit.push('Raw inputs restricted to local execution')
      audit.push('Direct identifiers excluded from outgoing payload')

      const derived: DerivedPayload = {
        ageBracket: getAgeBracket(age),
        bmiCategory,
        debtToIncomeBand: getDebtBand(income, debt),
        coarseRegion: getCoarseRegion(profile.postalCode),
        cardioMetabolicRisk: getRiskScore(
          heartRate,
          bmiCategory,
          profile.conditions,
          activity,
        ),
      }

      audit.push('Age, BMI and financial bands calculated locally')
      audit.push('Email and other identifiers remain on device')
      audit.push('Postal code reduced to a coarse region')

      setPayload(derived)

      const remotePayload = { cardioMetabolicRisk: derived.cardioMetabolicRisk }
      if (offline || !navigator.onLine) {
        audit.push('Offline mode: no API request made')
        setResult({ percentile: 0, recommendation: 'Local processing complete. Reconnect to request the demo benchmark.', status: 'OFFLINE' })
      } else {
        try {
          audit.push(`API request attempted: ${byteSize(remotePayload)} B JSON body, one derived field`)
          const response = await fetch('http://localhost:5000/api/benchmark', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(remotePayload),
            signal: AbortSignal.timeout(5000),
          })
          if (!response.ok) throw new Error('API request failed')
          const data = await response.json()
          const percentile = data.result?.percentile
          if (data.success !== true || typeof percentile !== 'number' || !Number.isFinite(percentile) || percentile < 1 || percentile > 99) {
            throw new Error('Invalid API response')
          }
          audit.push('Server response received and validated')
          setResult({ percentile, recommendation: 'Demo benchmark returned by the server. Not a clinical or statistical assessment.', status: 'REMOTE SUCCESS' })
        } catch {
          audit.push('Remote request failed; local results retained. Delivery may have occurred.')
          setResult({ percentile: 0, recommendation: 'Remote benchmark unavailable. Local calculations remain available.', status: 'LOCAL FALLBACK' })
        }
      }

      audit.push('Result reconstructed in browser')
      audit.push('Pipeline completed successfully')

      setLogs(audit)
    } catch (err) {
      console.error(err)
      setError('Pipeline failed. Please check your input values and try again.')
      setLogs([...audit, 'ERROR: Pipeline execution failed'])
    } finally {
      setRunning(false)
    }
  }

  const resetProfile = () => {
    setProfile(initialProfile)
    setPayload(null)
    setResult(null)
    setLogs([])
    setError('')
  }

  return (
    <div className="app-shell">
      <style>{`
        .app-shell {
          min-height: 100vh;
          background: #f3f8fa;
          color: #253341;
          font-family: Inter, sans-serif;
          padding-bottom: 45px;
        }
        .topbar {
          position: sticky;
          top: 0;
          z-index: 10;
          min-height: 88px;
          background: rgba(255,255,255,.97);
          border-bottom: 1px solid #dce8e9;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 15px max(calc((100vw - 1450px)/2), 5%);
          gap: 18px;
        }
        .brand { display:flex; align-items:center; gap:15px; }
        .brand-icon {
          width:50px;height:50px;border-radius:50%;
          display:grid;place-items:center;
          background:#009e8c;color:white;font-size:25px;
        }
        .brand-name {font-size:22px;font-weight:700;letter-spacing:-.5px}
        .brand-sub {font-size:13px;color:#78858f;margin-top:5px}
        .project-code {
          font-size:11px;letter-spacing:2px;color:#50877f;
          background:#eaf5f2;padding:8px 12px;border-radius:20px;
          white-space:nowrap;
        }
        .top-actions {display:flex;align-items:center;gap:12px}
        .status-pill {
          padding:10px 15px;border-radius:22px;
          background:#e7f5ef;color:#27805f;font-size:12px;
          font-weight:600;white-space:nowrap;
        }
        .status-pill.is-offline {background:#fff1e9;color:#a44f30}
        .offline-btn,.reset-btn {
          border:1px solid #d6e1e4;background:white;
          border-radius:25px;padding:11px 17px;
          color:#43515e;cursor:pointer;font-size:12px;
        }
        .offline-btn.active {background:#fff1e9;border-color:#e6b9a2;color:#a44f30}
        .main-content {max-width:1450px;margin:0 auto;padding:26px 5%}
        .steps {display:flex;flex-wrap:wrap;gap:10px;margin-bottom:28px}
        .step {
          background:white;border:1px solid #dce7e9;
          border-radius:30px;padding:9px 15px;
          display:flex;align-items:center;gap:10px;
          font-size:12px;color:#42515e;
        }
        .step-number {
          background:#d8f3eb;color:#168b79;border-radius:50%;
          width:23px;height:23px;display:grid;place-items:center;font-weight:700;
        }
        .dashboard {
          display:grid;grid-template-columns:minmax(300px, 390px) minmax(0,1fr);
          gap:22px;align-items:start;
        }
        .panel {
          background:white;border:1px solid #dce6e8;
          border-radius:23px;padding:23px;
          box-shadow:0 5px 16px rgba(32,65,75,.045);
          min-width:0;
        }
        .profile-panel {max-height:790px;overflow-y:auto}
        .panel-heading {
          display:flex;align-items:center;gap:11px;
          font-size:16px;font-weight:700;margin-bottom:6px;
        }
        .heading-number {
          width:30px;height:30px;border-radius:50%;
          background:#009f8d;color:white;display:grid;
          place-items:center;font-size:14px;flex-shrink:0;
        }
        .panel-subtitle {font-size:13px;color:#85919a;margin:0 0 22px 0}
        .field {margin-bottom:17px}
        .field-top {display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:7px}
        .field label {font-size:13px;color:#596773}
        .field input,.field select {
          width:100%;height:45px;border:1px solid #d5e1e5;
          border-radius:14px;background:#fbfcfd;
          padding:0 13px;font-size:14px;color:#344452;
          outline:none;font-family:inherit;
        }
        .field input:focus,.field select:focus {border-color:#00a28e;box-shadow:0 0 0 3px #dff5ef}
        .classification {
          font-size:10px;border-radius:20px;padding:5px 9px;
          white-space:nowrap;background:#f8eded;color:#b65b69;
        }
        .classification.financial,.classification.quasi-identifier {
          background:#f7f2e7;color:#a48542;
        }
        .classification.health,.classification.behavioral {
          background:#eaf3f1;color:#438579;
        }
        .profile-actions {display:flex;gap:9px;margin-top:20px}
        .primary-btn {
          background:#009e8b;color:white;border:0;border-radius:25px;
          padding:13px 20px;font-weight:700;cursor:pointer;
          font-size:13px;transition:.2s;
        }
        .primary-btn:hover {background:#008675;transform:translateY(-1px)}
        .primary-btn:disabled {opacity:.6;cursor:wait}
        .secondary-btn {
          background:white;color:#52616d;border:1px solid #d7e3e5;
          border-radius:25px;padding:12px 16px;cursor:pointer;
        }
        .right-column {display:grid;gap:22px;min-width:0}
        .section-top {
          display:flex;justify-content:space-between;align-items:center;
          gap:12px;flex-wrap:wrap;margin-bottom:21px;
        }
        .table-wrap {overflow-x:auto}
        .execution-table {width:100%;border-collapse:collapse;text-align:left;font-size:13px}
        .execution-table th {
          background:#edf5f6;color:#637581;padding:14px;
          font-size:10px;letter-spacing:1px;
        }
        .execution-table td {padding:15px 14px;border-bottom:1px solid #e4ebed;vertical-align:top}
        .computation-name {font-weight:700;color:#293a48}
        .computation-output {font-size:11px;color:#83909a;margin-top:7px}
        .mono {font-family:monospace;color:#667681;font-size:12px}
        .run-pill {
          background:#e8f4ef;color:#38836b;border:1px solid #c4ded4;
          padding:5px 10px;border-radius:20px;font-size:10px;font-weight:600;
        }
        .run-pill.remote {background:#e9f5f5;color:#318b91;border-color:#c7e4e4}
        .run-pill.blocked {background:#fff0e8;color:#b65e39;border-color:#efd1c1}
        .reason {font-size:12px;color:#7d8992;line-height:1.5}
        .data-grid {display:grid;grid-template-columns:1fr 1fr;gap:18px}
        .data-card {border:1px solid #e8cfd3;background:#fcf6f7;border-radius:17px;padding:17px;min-width:0}
        .data-card.derived {border-color:#c9e1d8;background:#f4faf7}
        .eyebrow {font-family:monospace;font-size:11px;letter-spacing:1.4px;color:#bc5866}
        .derived .eyebrow {color:#428b70}
        .big-size {font-size:28px;font-weight:700;margin:9px 0 13px}
        .json-box {
          background:#eef6f8;border-radius:12px;padding:13px;
          min-height:170px;max-height:220px;overflow:auto;
          white-space:pre-wrap;overflow-wrap:anywhere;
          font:12px/1.7 monospace;color:#47606b;
        }
        .derived .json-box {background:#eaf5ef}
        .empty-message {color:#849199;font-size:13px;padding:10px 0}
        .bar-row {margin-top:15px}
        .bar-label {display:flex;justify-content:space-between;font-size:11px;color:#73818a;margin-bottom:8px}
        .bar {height:10px;background:#edf1f2;border-radius:20px;overflow:hidden}
        .bar-fill {height:100%;border-radius:20px;background:#ce7c8b;transition:width .4s}
        .bar-fill.green {background:#00a18c}
        .result-grid {display:grid;grid-template-columns:1.1fr 1fr;gap:20px}
        .result-card {background:#f6faf9;border:1px solid #dceae4;border-radius:16px;padding:18px}
        .result-label {font-size:10px;letter-spacing:1.5px;color:#6e8b80;font-family:monospace}
        .result-value {font-size:24px;font-weight:700;margin:12px 0}
        .result-description {font-size:13px;line-height:1.7;color:#667680}
        .audit-box {background:#edf6f7;border-radius:14px;padding:15px}
        .audit-title {font-family:monospace;font-size:11px;letter-spacing:1.5px;margin-bottom:12px;color:#617780}
        .audit-line {font:11px/1.7 monospace;color:#5d737a;margin:5px 0;overflow-wrap:anywhere}
        .error-message {padding:12px;border-radius:12px;background:#fff0ed;color:#a74435;font-size:13px;margin-bottom:15px}
        .notice {font-size:11px;color:#77868c;line-height:1.6;margin-top:14px}
        .footer {text-align:center;font-size:11px;color:#91a0a6;margin-top:28px}
        @media(max-width:900px) {
          .dashboard {grid-template-columns:1fr}
          .profile-panel {max-height:650px}
          .topbar {padding:14px 4%;flex-wrap:wrap}
          .main-content {padding:22px 4%}
        }
        @media(max-width:600px) {
          .data-grid,.result-grid {grid-template-columns:1fr}
          .brand-sub {max-width:230px;line-height:1.5}
          .project-code {display:none}
          .top-actions {width:100%;justify-content:flex-start}
          .panel {padding:17px}
          .steps {gap:7px}
          .step {font-size:10px;padding:8px 10px}
        }
      `}</style>

      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">◇</div>
          <div>
            <div className="brand-name">DataShadow<span style={{ color: '#009e8b' }}>_</span></div>
            <div className="brand-sub">
              Zero-trust personal data: compute on device, ship only the shadow.
            </div>
          </div>
          <span className="project-code">03SNH-WD-03</span>
        </div>

        <div className="top-actions">
          <span className={`status-pill ${isOffline ? 'is-offline' : ''}`} role="status">
            ● {isOffline ? 'OFFLINE' : 'ONLINE'}
          </span>
          <button
            className={`offline-btn ${offline ? 'active' : ''}`}
            disabled={running}
            onClick={() => {
              setOffline((previous) => !previous)
              setPayload(null)
              setResult(null)
              setLogs([])
            }}
          >
            {offline ? 'End simulation' : 'Simulate offline'}
          </button>
        </div>
      </header>

      <main className="main-content">
        <nav className="steps">
          {[
            'Classify on device',
            'Plan execution',
            'Send the minimum',
            'Reconstruct result',
          ].map((step, index) => (
            <div className="step" key={step}>
              <span className="step-number">{index + 1}</span>
              {step}
            </div>
          ))}
        </nav>

        <div className="dashboard">
          <section className="panel profile-panel">
            <div className="panel-heading">
              <span className="heading-number">1</span>
              Classify on device
            </div>
            <p className="panel-subtitle">· your profile, never uploaded</p>

            {fieldKeys.map((key) => (
              <div className="field" key={key}>
                <div className="field-top">
                  <label htmlFor={key}>{fieldLabels[key]}</label>
                  <span className={`classification ${classifications[key]}`}>
                    {classifications[key]}
                  </span>
                </div>
                <input
                  id={key}
                  disabled={running}
                  type={key === 'dateOfBirth' ? 'date' : 'text'}
                  value={profile[key]}
                  onChange={(event) => updateField(key, event.target.value)}
                />
              </div>
            ))}

            <div className="profile-actions">
              <button className="secondary-btn" onClick={resetProfile} disabled={running}>
                Reset profile
              </button>
            </div>

            <p className="notice">
              All 13 profile fields are processed in the browser. Direct
              identifiers are excluded from the derived payload.
            </p>
          </section>

          <div className="right-column">
            <section className="panel">
              <div className="section-top">
                <div>
                  <div className="panel-heading">
                    <span className="heading-number">2</span>
                    Plan execution
                  </div>
                  <p className="panel-subtitle" style={{ marginBottom: 0 }}>
                    · automatic local vs remote
                  </p>
                </div>

                <button
                  className="primary-btn"
                  onClick={runPipeline}
                  disabled={running}
                >
                  {running ? 'Processing...' : 'Run pipeline →'}
                </button>
              </div>

              <div className="table-wrap">
                <table className="execution-table">
                  <thead>
                    <tr>
                      <th>COMPUTATION</th>
                      <th>RAW INPUTS</th>
                      <th>RUNS</th>
                      <th>REASON</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div className="computation-name">Age bracket</div>
                        <div className="computation-output">→ 10-year bracket</div>
                      </td>
                      <td className="mono">dateOfBirth</td>
                      <td><span className="run-pill">LOCAL</span></td>
                      <td className="reason">Personal information; compute on device</td>
                    </tr>
                    <tr>
                      <td>
                        <div className="computation-name">BMI category</div>
                        <div className="computation-output">→ WHO category</div>
                      </td>
                      <td className="mono">heightCm, weightKg</td>
                      <td><span className="run-pill">LOCAL</span></td>
                      <td className="reason">Sensitive health inputs; compute on device</td>
                    </tr>
                    <tr>
                      <td>
                        <div className="computation-name">Debt-to-income</div>
                        <div className="computation-output">→ Low / moderate / high</div>
                      </td>
                      <td className="mono">annualIncome, monthlyDebt</td>
                      <td><span className="run-pill">LOCAL</span></td>
                      <td className="reason">Financial inputs; compute on device</td>
                    </tr>
                    <tr>
                      <td>
                        <div className="computation-name">Coarse region</div>
                        <div className="computation-output">→ 3-digit prefix</div>
                      </td>
                      <td className="mono">postalCode</td>
                      <td><span className="run-pill">LOCAL</span></td>
                      <td className="reason">Location data; minimize on device</td>
                    </tr>
                    <tr>
                      <td>
                        <div className="computation-name">Demo benchmark</div>
                        <div className="computation-output">→ Illustrative index</div>
                      </td>
                      <td className="mono">cardioMetabolicRisk</td>
                      <td>
                        <span className={`run-pill ${isOffline ? 'blocked' : 'remote'}`}>
                          {isOffline ? 'SKIPPED' : 'REMOTE*'}
                        </span>
                      </td>
                      <td className="reason">
                        {isOffline
                          ? 'Offline mode; remote computation unavailable'
                          : 'Only the demo score is eligible for remote processing'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="notice">
                * Remote mode attempts a real API request using one derived score.
                The score is sensitive and the benchmark is illustrative.
              </p>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <span className="heading-number">3</span>
                Send the minimum
              </div>
              <p className="panel-subtitle">· raw profile vs proposed API body (not proof of delivery)</p>

              <div className="data-grid">
                <div className="data-card">
                  <div className="eyebrow">TRADITIONAL APP WOULD SEND</div>
                  <div className="big-size">{formatBytes(rawBytes)}</div>
                  <div className="json-box">
                    {JSON.stringify(profile, null, 2)}
                  </div>
                  <p className="notice">13 raw fields · includes personal information</p>
                </div>

                <div className="data-card derived">
                  <div className="eyebrow">DATASHADOW REMOTE BODY PREVIEW</div>
                  <div className="big-size">
                    {payload ? formatBytes(derivedBytes) : '—'}
                  </div>
                  <div className="json-box">
                    {payload
                      ? JSON.stringify(remotePayload, null, 2)
                      : 'Run the pipeline to see the derived representation.'}
                  </div>
                  <p className="notice">
                    {payload
                      ? '1 derived field · sensitive demo score · not anonymous'
                      : 'Only minimized features will be prepared.'}
                  </p>
                </div>
              </div>

              <div className="bar-row">
                <div className="bar-label">
                  <span>Raw profile</span>
                  <span>{formatBytes(rawBytes)}</span>
                </div>
                <div className="bar">
                  <div className="bar-fill" style={{ width: '100%' }} />
                </div>
              </div>

              <div className="bar-row">
                <div className="bar-label">
                  <span>Derived payload</span>
                  <span>{formatBytes(derivedBytes)}</span>
                </div>
                <div className="bar">
                  <div
                    className="bar-fill green"
                    style={{
                      width: payload
                        ? `${Math.max(2, (derivedBytes / rawBytes) * 100)}%`
                        : '0%',
                    }}
                  />
                </div>
              </div>

              {payload && (
                <p className="notice">
                  Prepared JSON body is approximately {savings}% smaller than the raw
                  profile. This is a size comparison, not a formal privacy guarantee.
                </p>
              )}
            </section>

            <section className="panel">
              <div className="panel-heading">
                <span className="heading-number">4</span>
                Reconstruct result
              </div>
              <p className="panel-subtitle">· identity re-joined on device</p>

              {error && <div className="error-message">{error}</div>}

              {result && payload ? (
                <div className="result-grid">
                  <div className="result-card">
                    <div className="result-label">PROCESSING RESULT</div>
                    <div className="result-value">{result.status}</div>
                    <div className="result-description">
                      <strong>Profile:</strong> {profile.fullName}
                      <br />
                      <strong>Age bracket:</strong> {payload.ageBracket}
                      <br />
                      <strong>BMI category:</strong> {payload.bmiCategory}
                      <br />
                      <strong>Debt band:</strong> {payload.debtToIncomeBand}
                      <br />
                      <strong>Demo score:</strong> {payload.cardioMetabolicRisk}/100
                      {result.percentile > 0 && (
                        <>
                          <br />
                          <strong>Demo benchmark index:</strong> {result.percentile}
                        </>
                      )}
                      <br /><br />
                      {result.recommendation}
                    </div>
                  </div>

                  <div className="audit-box">
                    <div className="audit-title">AUDIT LOG</div>
                    {logs.map((log, index) => (
                      <div className="audit-line" key={`${index}-${log}`}>
                        {String(index + 1).padStart(2, '0')} · {log}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="result-grid">
                  <div className="empty-message">
                    {running ? 'Processing your profile...' : 'No result yet. Run the pipeline to reconstruct the result.'}
                  </div>
                  <div className="audit-box">
                    <div className="audit-title">AUDIT LOG</div>
                    <div className="audit-line">
                      {running ? 'Processing...' : 'Nothing yet.'}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        <div className="footer">
          DataShadow Web · Zero-Trust Personal Data Architecture · 03SNH-WD-03
        </div>
      </main>
    </div>
  )
}

export default App

