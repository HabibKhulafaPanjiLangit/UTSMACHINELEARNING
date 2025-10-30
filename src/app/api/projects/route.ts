import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const projects = await db.regressionProject.findMany({
      orderBy: {
        updatedAt: 'desc'
      }
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, dataPoints, slope, intercept, r2, equation } = body;

    if (!name || !dataPoints) {
      return NextResponse.json(
        { error: 'Name and dataPoints are required' },
        { status: 400 }
      );
    }

    const project = await db.regressionProject.create({
      data: {
        name,
        description: description || null,
        dataPoints,
        slope: slope || null,
        intercept: intercept || null,
        r2: r2 || null,
        equation: equation || null,
      }
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}