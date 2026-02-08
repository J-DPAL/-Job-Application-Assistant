import { useEffect, useMemo, useState } from 'react'
import Button from '../components/common/Button.jsx'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import Input from '../components/common/Input.jsx'
import LoadingSpinner from '../components/common/LoadingSpinner.jsx'
import TextArea from '../components/common/TextArea.jsx'
import ProfileCard from '../components/profile/ProfileCard.jsx'
import { get, post } from '../services/apiClient.js'
import useApiRequest from '../services/useApiRequest.js'

const emptyEducation = { degree: '', institution: '', year: '' }
const emptyWorkExperience = { company: '', title: '', dates: '', description: '' }

const parseLocation = (location) => {
  if (!location) {
    return { city: '', country: '' }
  }
  if (typeof location === 'object') {
    return {
      city: location.city ?? '',
      country: location.country ?? '',
    }
  }
  if (typeof location === 'string') {
    const parts = location.split(',').map((part) => part.trim())
    if (parts.length >= 2) {
      return { city: parts[0], country: parts.slice(1).join(', ') }
    }
    return { city: location, country: '' }
  }
  return { city: '', country: '' }
}

const normalizeList = (value) => (Array.isArray(value) ? value : [])

const isValidUrl = (value) => {
  if (!value) return true
  try {
    const url = new URL(value)
    return Boolean(url.protocol && url.hostname)
  } catch {
    return false
  }
}

const buildPayload = (formData, userId) => {
  const education = formData.education
    .map((entry) => ({
      degree: entry.degree.trim(),
      institution: entry.institution.trim(),
      year: entry.year ? Number(entry.year) : undefined,
    }))
    .filter((entry) => entry.degree || entry.institution || entry.year)

  const workExperience = formData.workExperience
    .map((entry) => ({
      company: entry.company.trim(),
      title: entry.title.trim(),
      dates: entry.dates.trim(),
      description: entry.description.trim(),
    }))
    .filter((entry) => entry.company || entry.title || entry.dates || entry.description)

  return {
    user_id: userId,
    name: formData.name.trim(),
    email: formData.email.trim(),
    skills: formData.skills.trim(),
    experience: formData.experience.trim(),
    phone_number: formData.phoneNumber.trim(),
    location: {
      city: formData.locationCity.trim(),
      country: formData.locationCountry.trim(),
    },
    linkedin_url: formData.linkedinUrl.trim(),
    portfolio_url: formData.portfolioUrl.trim(),
    github_url: formData.githubUrl.trim(),
    work_authorization: formData.workAuthorization.trim(),
    years_of_experience: formData.yearsOfExperience
      ? Number(formData.yearsOfExperience)
      : undefined,
    preferred_roles: formData.preferredRoles,
    education,
    work_experience: workExperience,
  }
}

const validateForm = (formData) => {
  const errors = {}

  if (!formData.name.trim()) errors.name = 'Name is required.'
  if (!formData.email.trim()) errors.email = 'Email is required.'
  if (!formData.phoneNumber.trim()) errors.phoneNumber = 'Phone number is required.'
  if (!formData.locationCity.trim()) errors.locationCity = 'City is required.'
  if (!formData.locationCountry.trim()) errors.locationCountry = 'Country is required.'
  if (!formData.linkedinUrl.trim()) errors.linkedinUrl = 'LinkedIn URL is required.'
  if (!formData.portfolioUrl.trim()) errors.portfolioUrl = 'Portfolio URL is required.'
  if (!formData.workAuthorization.trim()) {
    errors.workAuthorization = 'Work authorization is required.'
  }
  if (!formData.yearsOfExperience && formData.yearsOfExperience !== 0) {
    errors.yearsOfExperience = 'Years of experience is required.'
  }

  if (!isValidUrl(formData.linkedinUrl)) errors.linkedinUrl = 'Enter a valid URL.'
  if (!isValidUrl(formData.portfolioUrl)) errors.portfolioUrl = 'Enter a valid URL.'
  if (!isValidUrl(formData.githubUrl)) errors.githubUrl = 'Enter a valid URL.'

  const yearsValue = Number(formData.yearsOfExperience)
  if (Number.isNaN(yearsValue) || yearsValue < 0 || yearsValue > 60) {
    errors.yearsOfExperience = 'Enter a value between 0 and 60.'
  }

  const educationErrors = formData.education.map(() => ({}))
  formData.education.forEach((entry, index) => {
    const hasAny = Object.values(entry).some((value) => String(value || '').trim())
    if (!hasAny) return
    if (!entry.degree.trim()) educationErrors[index].degree = 'Degree is required.'
    if (!entry.institution.trim()) {
      educationErrors[index].institution = 'Institution is required.'
    }
    const yearValue = Number(entry.year)
    if (!entry.year) {
      educationErrors[index].year = 'Year is required.'
    } else if (Number.isNaN(yearValue) || yearValue < 1900 || yearValue > 2100) {
      educationErrors[index].year = 'Enter a valid year.'
    }
  })

  const workErrors = formData.workExperience.map(() => ({}))
  formData.workExperience.forEach((entry, index) => {
    const hasAny = Object.values(entry).some((value) => String(value || '').trim())
    if (!hasAny) return
    if (!entry.company.trim()) workErrors[index].company = 'Company is required.'
    if (!entry.title.trim()) workErrors[index].title = 'Title is required.'
    if (!entry.dates.trim()) workErrors[index].dates = 'Dates are required.'
    if (!entry.description.trim())
      workErrors[index].description = 'Description is required.'
  })

  const hasEducationErrors = educationErrors.some(
    (entry) => Object.keys(entry).length > 0,
  )
  const hasWorkErrors = workErrors.some((entry) => Object.keys(entry).length > 0)

  return {
    errors: {
      ...errors,
      education: educationErrors,
      workExperience: workErrors,
    },
    isValid: Object.keys(errors).length === 0 && !hasEducationErrors && !hasWorkErrors,
  }
}

function ProfilePage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    skills: '',
    experience: '',
    phoneNumber: '',
    locationCity: '',
    locationCountry: '',
    linkedinUrl: '',
    portfolioUrl: '',
    githubUrl: '',
    workAuthorization: '',
    yearsOfExperience: '',
    preferredRoles: [],
    education: [emptyEducation],
    workExperience: [emptyWorkExperience],
  })
  const [preferredRoleInput, setPreferredRoleInput] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [validationErrors, setValidationErrors] = useState({})
  const loadRequest = useApiRequest({ initialLoading: true })
  const {
    run: runLoad,
    setError: setLoadError,
    isLoading,
    error: loadError,
  } = loadRequest
  const saveRequest = useApiRequest()
  const storedUserId = useMemo(() => window.localStorage.getItem('user_id'), [])
  const userId = useMemo(() => {
    if (!storedUserId) return null
    const numericUserId = Number(storedUserId)
    return Number.isNaN(numericUserId) ? null : numericUserId
  }, [storedUserId])
  const errorMessage = useMemo(
    () => saveRequest.error || loadError,
    [loadError, saveRequest.error],
  )

  useEffect(() => {
    if (!storedUserId) {
      setLoadError('Missing user_id in localStorage.')
      return
    }

    if (!userId) {
      setLoadError('Invalid user_id in localStorage.')
      return
    }

    const fetchProfile = async () => {
      try {
        const response = await runLoad(
          () => get(`/api/profile/${userId}`),
          'Unable to load profile. Please try again.',
        )
        const profile = response?.profile ?? {}

        const location = parseLocation(profile.location)

        setFormData({
          name: profile.name ?? '',
          email: profile.email ?? '',
          skills: profile.skills ?? '',
          experience: profile.experience ?? '',
          phoneNumber: profile.phone_number ?? profile.phone ?? '',
          locationCity: location.city,
          locationCountry: location.country,
          linkedinUrl: profile.linkedin_url ?? profile.linkedin ?? '',
          portfolioUrl: profile.portfolio_url ?? profile.portfolio ?? '',
          githubUrl: profile.github_url ?? '',
          workAuthorization: profile.work_authorization ?? '',
          yearsOfExperience:
            profile.years_of_experience === 0
              ? '0'
              : (profile.years_of_experience?.toString() ?? ''),
          preferredRoles: normalizeList(profile.preferred_roles),
          education: normalizeList(profile.education).length
            ? profile.education.map((entry) => ({
                degree: entry.degree ?? '',
                institution: entry.institution ?? '',
                year: entry.year?.toString() ?? '',
              }))
            : [emptyEducation],
          workExperience: normalizeList(profile.work_experience).length
            ? profile.work_experience.map((entry) => ({
                company: entry.company ?? '',
                title: entry.title ?? '',
                dates: entry.dates ?? '',
                description: entry.description ?? '',
              }))
            : [emptyWorkExperience],
        })
      } catch {
        return
      }
    }

    fetchProfile()
  }, [runLoad, setLoadError, storedUserId, userId])

  const handleChange = (field) => (event) => {
    setFormData((current) => ({ ...current, [field]: event.target.value }))
  }

  const handlePreferredRoleAdd = () => {
    const trimmed = preferredRoleInput.trim()
    if (!trimmed) return
    setFormData((current) => ({
      ...current,
      preferredRoles: Array.from(new Set([...current.preferredRoles, trimmed])),
    }))
    setPreferredRoleInput('')
  }

  const handlePreferredRoleRemove = (role) => {
    setFormData((current) => ({
      ...current,
      preferredRoles: current.preferredRoles.filter((item) => item !== role),
    }))
  }

  const handleEducationChange = (index, field) => (event) => {
    const value = event.target.value
    setFormData((current) => {
      const next = [...current.education]
      next[index] = { ...next[index], [field]: value }
      return { ...current, education: next }
    })
  }

  const handleWorkChange = (index, field) => (event) => {
    const value = event.target.value
    setFormData((current) => {
      const next = [...current.workExperience]
      next[index] = { ...next[index], [field]: value }
      return { ...current, workExperience: next }
    })
  }

  const addEducationEntry = () => {
    setFormData((current) => ({
      ...current,
      education: [...current.education, { ...emptyEducation }],
    }))
  }

  const removeEducationEntry = (index) => {
    setFormData((current) => {
      const next = current.education.filter((_, idx) => idx !== index)
      return { ...current, education: next.length ? next : [emptyEducation] }
    })
  }

  const addWorkEntry = () => {
    setFormData((current) => ({
      ...current,
      workExperience: [...current.workExperience, { ...emptyWorkExperience }],
    }))
  }

  const removeWorkEntry = (index) => {
    setFormData((current) => {
      const next = current.workExperience.filter((_, idx) => idx !== index)
      return { ...current, workExperience: next.length ? next : [emptyWorkExperience] }
    })
  }

  const handleSave = async () => {
    if (!userId) {
      saveRequest.setError('Missing user_id. Please refresh and try again.')
      return
    }

    setStatusMessage('')
    const { errors, isValid } = validateForm(formData)
    setValidationErrors(errors)
    if (!isValid) {
      saveRequest.setError('Please fix the highlighted fields before saving.')
      return
    }

    try {
      await saveRequest.run(
        () => post('/api/profile', buildPayload(formData, userId)),
        'Unable to save profile. Please try again.',
      )
      setStatusMessage('Profile saved')
    } catch {
      return
    }
  }

  const educationErrors = validationErrors.education || []
  const workErrors = validationErrors.workExperience || []

  return (
    <div className="space-y-4">
      <h1 className="section-title">Profile</h1>
      <ProfileCard name={formData.name} />
      <div className="surface-card space-y-6 p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LoadingSpinner size={16} />
            <span>Loading profile...</span>
          </div>
        ) : (
          <>
            <section className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Basic details
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Name"
                  placeholder="Jane Doe"
                  value={formData.name}
                  onChange={handleChange('name')}
                  error={validationErrors.name}
                />
                <Input
                  label="Email"
                  placeholder="jane@example.com"
                  type="email"
                  value={formData.email}
                  onChange={handleChange('email')}
                  error={validationErrors.email}
                />
              </div>
              <Input
                label="Phone number"
                placeholder="+1 555 123 4567"
                value={formData.phoneNumber}
                onChange={handleChange('phoneNumber')}
                error={validationErrors.phoneNumber}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="City"
                  placeholder="Seattle"
                  value={formData.locationCity}
                  onChange={handleChange('locationCity')}
                  error={validationErrors.locationCity}
                />
                <Input
                  label="Country"
                  placeholder="United States"
                  value={formData.locationCountry}
                  onChange={handleChange('locationCountry')}
                  error={validationErrors.locationCountry}
                />
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Links
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="LinkedIn URL"
                  placeholder="https://www.linkedin.com/in/your-handle"
                  value={formData.linkedinUrl}
                  onChange={handleChange('linkedinUrl')}
                  error={validationErrors.linkedinUrl}
                />
                <Input
                  label="Portfolio URL"
                  placeholder="https://your-portfolio.com"
                  value={formData.portfolioUrl}
                  onChange={handleChange('portfolioUrl')}
                  error={validationErrors.portfolioUrl}
                />
              </div>
              <Input
                label="GitHub URL (optional)"
                placeholder="https://github.com/your-handle"
                value={formData.githubUrl}
                onChange={handleChange('githubUrl')}
                error={validationErrors.githubUrl}
              />
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Experience overview
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Work authorization"
                  placeholder="US Citizen, H1B, OPT"
                  value={formData.workAuthorization}
                  onChange={handleChange('workAuthorization')}
                  error={validationErrors.workAuthorization}
                />
                <Input
                  label="Years of experience"
                  placeholder="5"
                  type="number"
                  value={formData.yearsOfExperience}
                  onChange={handleChange('yearsOfExperience')}
                  error={validationErrors.yearsOfExperience}
                />
              </div>
              <Input
                label="Skills"
                placeholder="React, Flask, PostgreSQL"
                value={formData.skills}
                onChange={handleChange('skills')}
              />
              <TextArea
                label="Work experience summary"
                placeholder="Share a quick summary of your recent roles."
                rows={5}
                value={formData.experience}
                onChange={handleChange('experience')}
              />
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Preferred roles
                </h2>
                <Button
                  variant="secondary"
                  onClick={handlePreferredRoleAdd}
                  disabled={!preferredRoleInput.trim()}
                >
                  Add role
                </Button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  label="Role title"
                  placeholder="Frontend Engineer"
                  value={preferredRoleInput}
                  onChange={(event) => setPreferredRoleInput(event.target.value)}
                />
              </div>
              {formData.preferredRoles.length ? (
                <div className="flex flex-wrap gap-2">
                  {formData.preferredRoles.map((role) => (
                    <span
                      key={role}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700"
                    >
                      {role}
                      <button
                        className="text-slate-500 hover:text-slate-700"
                        onClick={() => handlePreferredRoleRemove(role)}
                        type="button"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">Add the roles you are targeting.</p>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Education
                </h2>
                <Button variant="secondary" onClick={addEducationEntry}>
                  Add education
                </Button>
              </div>
              <div className="space-y-4">
                {formData.education.map((entry, index) => (
                  <div key={`education-${index}`} className="surface-soft space-y-4 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-700">
                        Education #{index + 1}
                      </p>
                      <button
                        className="text-xs font-semibold text-rose-600"
                        onClick={() => removeEducationEntry(index)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Input
                        label="Degree"
                        placeholder="B.S. Computer Science"
                        value={entry.degree}
                        onChange={handleEducationChange(index, 'degree')}
                        error={educationErrors[index]?.degree}
                      />
                      <Input
                        label="Institution"
                        placeholder="State University"
                        value={entry.institution}
                        onChange={handleEducationChange(index, 'institution')}
                        error={educationErrors[index]?.institution}
                      />
                      <Input
                        label="Year"
                        placeholder="2022"
                        type="number"
                        value={entry.year}
                        onChange={handleEducationChange(index, 'year')}
                        error={educationErrors[index]?.year}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Work experience
                </h2>
                <Button variant="secondary" onClick={addWorkEntry}>
                  Add role
                </Button>
              </div>
              <div className="space-y-4">
                {formData.workExperience.map((entry, index) => (
                  <div key={`work-${index}`} className="surface-soft space-y-4 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-700">
                        Role #{index + 1}
                      </p>
                      <button
                        className="text-xs font-semibold text-rose-600"
                        onClick={() => removeWorkEntry(index)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Input
                        label="Company"
                        placeholder="Acme Co."
                        value={entry.company}
                        onChange={handleWorkChange(index, 'company')}
                        error={workErrors[index]?.company}
                      />
                      <Input
                        label="Title"
                        placeholder="Frontend Engineer"
                        value={entry.title}
                        onChange={handleWorkChange(index, 'title')}
                        error={workErrors[index]?.title}
                      />
                    </div>
                    <Input
                      label="Dates"
                      placeholder="Jan 2022 - Present"
                      value={entry.dates}
                      onChange={handleWorkChange(index, 'dates')}
                      error={workErrors[index]?.dates}
                    />
                    <TextArea
                      label="Description"
                      placeholder="Summarize your impact, scope, and achievements."
                      rows={4}
                      value={entry.description}
                      onChange={handleWorkChange(index, 'description')}
                    />
                    {workErrors[index]?.description ? (
                      <p className="text-xs text-red-500">
                        {workErrors[index]?.description}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            <div className="flex items-center gap-3">
              <Button
                variant="primary"
                onClick={handleSave}
                disabled={saveRequest.isLoading}
                isLoading={saveRequest.isLoading}
              >
                {saveRequest.isLoading ? 'Saving' : 'Save'}
              </Button>
              {statusMessage ? (
                <span className="text-sm text-emerald-600">{statusMessage}</span>
              ) : null}
            </div>
          </>
        )}
        <ErrorAlert message={errorMessage} />
      </div>
    </div>
  )
}

export default ProfilePage
