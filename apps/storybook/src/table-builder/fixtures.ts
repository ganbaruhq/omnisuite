export type MemberStatus = "active" | "invited" | "suspended";

export interface Member {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly status: MemberStatus;
  readonly seats: number;
  /** `YYYY-MM-DD`. */
  readonly joined: string;
}

export const MEMBERS: readonly Member[] = [
  {
    id: "m1",
    name: "Ada Lovelace",
    email: "ada@example.com",
    role: "Owner",
    status: "active",
    seats: 12,
    joined: "2024-03-14",
  },
  {
    id: "m2",
    name: "Grace Hopper",
    email: "grace@example.com",
    role: "Engineer",
    status: "active",
    seats: 4,
    joined: "2024-07-02",
  },
  {
    id: "m3",
    name: "Alan Turing",
    email: "alan@example.com",
    role: "Analyst",
    status: "invited",
    seats: 1,
    joined: "2025-01-20",
  },
  {
    id: "m4",
    name: "Katherine Johnson",
    email: "katherine@example.com",
    role: "Engineer",
    status: "suspended",
    seats: 0,
    joined: "2025-09-08",
  },
];
