import { NextResponse } from 'next/server';

export async function GET() {
  // Simulate a database delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  const user = {
    name: 'John Doe',
    email: 'john@example.com',
    role: 'Admin',
    lastLogin: new Date().toISOString(),
    stats: {
      projects: 12,
      tasks: 45,
      completed: 38
    }
  };

  return NextResponse.json(user);
}
