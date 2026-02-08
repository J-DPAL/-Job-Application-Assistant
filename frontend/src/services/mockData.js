export const mockProfile = {
  name: 'Jordan Lee',
  email: 'jordan.lee@example.com',
  skills: 'React, Flask, PostgreSQL',
  experience: '3+ years building full-stack apps with product-focused teams.',
  title: 'Software Engineer',
  location: 'Remote',
}

export const mockResumeAnalysis = {
  matchScore: 86,
  strengths: ['Strong React fundamentals', 'API integration experience'],
  missingSkills: ['Kubernetes', 'CI/CD automation'],
  suggestions: [
    'Add recent production deployments to highlight delivery experience.',
    'Mention collaboration with product teams to show cross-functional work.',
  ],
}

export const mockTailoredAnswer = {
  question: 'Tell us about yourself.',
  answer:
    'I am excited about this role because it aligns with my experience building reliable APIs and collaborating closely with design and product teams. In my last role, I improved response times by optimizing queries and helped launch a feature that increased user engagement.',
}

export const mockApplications = [
  {
    id: 'app-001',
    company: 'Northwind Labs',
    role: 'Frontend Engineer',
    status: 'Submitted',
  },
  {
    id: 'app-002',
    company: 'Blue Ridge Health',
    role: 'Product Engineer',
    status: 'Interview Requested',
  },
  {
    id: 'app-003',
    company: 'Nimbus Analytics',
    role: 'Full Stack Developer',
    status: 'Not Submitted',
  },
]
