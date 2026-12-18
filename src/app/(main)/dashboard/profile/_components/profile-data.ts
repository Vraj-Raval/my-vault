interface PersonReference {
  name: string;
  role: string;
  initials: string;
}

export interface ProfileDocument {
  id: string;
  name: string;
  category: string;
  updatedAt: string;
  status: "Signed" | "Current";
  isRestricted: boolean;
}

export interface ProfileRecord {
  name: string;
  preferredName: string;
  legalName: string;
  pronouns: string;
  initials: string;
  avatar: string;
  engagementStatus: "Active";
  jobTitle: string;
  jobLevel: string;
  department: string;
  team: string;
  currentProject: string;
  workEmail: string;
  personalEmail: string;
  workPhone: string;
  workplace: string;
  timeZone: string;
  contractorId: string;
  startDate: string;
  engagementLength: string;
  employmentType: string;
  weeklyHours: string;
  schedule: string;
  contractingEntity: string;
  noticePeriod: string;
  dateOfBirth: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  manager: PersonReference;
  bio: string;
  leavePolicy: string;
  annualLeaveAllowance: string;
  remainingLeave: string;
  carriedOverLeave: string;
  usedLeave: string;
  scheduledLeave: string;
  pendingLeaveRequests: string;
  leaveYear: string;
  nextLeave: string;
  lastWorkingDay: string;
  updatedBy: string;
  updatedAt: string;
  documents: ProfileDocument[];
}

export const profile: ProfileRecord = {
  name: "Demo User",
  preferredName: "Demo",
  legalName: "Demo User",
  pronouns: "They / them",
  initials: "DU",
  avatar: "",
  engagementStatus: "Active",
  jobTitle: "Team Member",
  jobLevel: "Staff",
  department: "Operations",
  team: "Operations",
  currentProject: "My Vault",
  workEmail: "demo@example.com",
  personalEmail: "demo@example.com",
  workPhone: "—",
  workplace: "Remote",
  timeZone: "UTC+5:30",
  contractorId: "DEMO-001",
  startDate: "January 1, 2026",
  engagementLength: "—",
  employmentType: "Contractor",
  weeklyHours: "40 hours",
  schedule: "Monday–Friday · 9:00 AM–5:30 PM",
  contractingEntity: "Sample Company",
  noticePeriod: "30 days",
  dateOfBirth: "—",
  address: "—",
  emergencyContact: "—",
  emergencyPhone: "—",
  manager: {
    name: "Sample Manager",
    role: "Manager",
    initials: "SM",
  },
  bio: "This is a sample profile. Replace it with your account data when authentication is connected.",
  leavePolicy: "Contract leave allowance",
  annualLeaveAllowance: "25 days",
  remainingLeave: "18 days",
  carriedOverLeave: "0 days",
  usedLeave: "7 days",
  scheduledLeave: "5 days",
  pendingLeaveRequests: "0",
  leaveYear: "January 1–December 31, 2026",
  nextLeave: "August 24–28, 2026",
  lastWorkingDay: "October 3, 2026",
  updatedBy: "Demo User",
  updatedAt: "August 8, 2026",
  documents: [
    {
      id: "doc-1",
      name: "Contractor agreement",
      category: "Contract",
      updatedAt: "Mar 18, 2022",
      status: "Signed",
      isRestricted: false,
    },
    {
      id: "doc-2",
      name: "Confidentiality agreement",
      category: "Compliance",
      updatedAt: "Mar 18, 2022",
      status: "Signed",
      isRestricted: true,
    },
    {
      id: "doc-4",
      name: "Information security policy acknowledgement",
      category: "Policy",
      updatedAt: "Jan 8, 2026",
      status: "Current",
      isRestricted: false,
    },
  ],
};
