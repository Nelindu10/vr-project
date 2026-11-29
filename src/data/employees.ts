import type { EmployeeId, EmployeeProfile } from '../types/office';

export const EMPLOYEES: Record<EmployeeId, EmployeeProfile> = {
  sarah: {
    id: 'sarah',
    name: 'Sarah',
    role: 'Project Manager',
    label: 'Sarah — Project Manager',
    initials: 'SP',
    gender: 'female',
    accentHex: '#2563EB',
    position: [3.35, 0, -1.65],
    rotationY: -0.58,
    initialGreeting:
      'Welcome to Day 1! Glad to have you on board as our Junior Business Analyst Intern. Our client portal is experiencing slow login and checkout responses. Go speak with David (Senior Systems Engineer) to uncover the technical root causes, then return here and submit your brief action plan.',
    quickPrompts: [
      'What symptoms are clients seeing?',
      'Where can I find David?',
      'What should my action plan cover?',
    ],
  },
  david: {
    id: 'david',
    name: 'David',
    role: 'Senior Systems Engineer',
    label: 'David — Senior Systems Engineer',
    initials: 'DS',
    gender: 'male',
    accentHex: '#0F766E',
    position: [-3.45, 0, 2.05],
    rotationY: 0.72,
    initialGreeting:
      "Hey there! Welcome to the engineering corner. Sarah told me you're investigating the client portal slowdowns—what would you like to know about our backend and database traces?",
    quickPrompts: [
      'What is causing the slow login and checkout?',
      'Which database table is affected?',
      'What fixes do you recommend?',
    ],
  },
  chloe: {
    id: 'chloe',
    name: 'Chloe',
    role: 'Product Owner',
    label: 'Chloe — Product Owner',
    initials: 'CP',
    gender: 'female',
    accentHex: '#0D9488',
    position: [6.15, 0, 0.1],
    rotationY: -Math.PI / 2,
    initialGreeting:
      "Welcome to Day 2! Yesterday you helped pinpoint the client portal bottlenecks—today we're finalizing our Q4 Sprint Backlog. Ask me about our top user stories, sprint capacity, and acceptance criteria, then submit your Sprint Backlog summary below!",
    quickPrompts: [
      'What are the top user stories for this sprint?',
      'How should we prioritize P0 vs P1 scope?',
      'What acceptance criteria do you need?',
    ],
  },
};

export const EMPLOYEE_LIST: EmployeeProfile[] = [EMPLOYEES.sarah, EMPLOYEES.david];
export const CHLOE_PROFILE: EmployeeProfile = EMPLOYEES.chloe;

