import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET all tracked flights
export async function GET() {
  try {
    const trackedFlights = await db.trackedFlight.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, flights: trackedFlights });
  } catch (error) {
    console.error('Failed to fetch tracked flights:', error);
    return NextResponse.json(
      { success: false, error: '获取追踪航班失败' },
      { status: 500 }
    );
  }
}

// POST add a tracked flight
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { flightNumber, airline, departure, arrival, departureTime, arrivalTime, status, date, note } = body;

    if (!flightNumber || !departure || !arrival || !date) {
      return NextResponse.json(
        { success: false, error: '缺少必要字段' },
        { status: 400 }
      );
    }

    const trackedFlight = await db.trackedFlight.create({
      data: {
        flightNumber,
        airline: airline || '',
        departure,
        arrival,
        departureTime: departureTime || null,
        arrivalTime: arrivalTime || null,
        status: status || 'unknown',
        date,
        note: note || null,
      },
    });

    return NextResponse.json({ success: true, flight: trackedFlight });
  } catch (error) {
    console.error('Failed to add tracked flight:', error);
    return NextResponse.json(
      { success: false, error: '添加追踪航班失败' },
      { status: 500 }
    );
  }
}

// PATCH update a tracked flight's note
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少航班ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { note } = body;

    await db.trackedFlight.update({
      where: { id },
      data: { note: note || null },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to update tracked flight note:', error);
    return NextResponse.json(
      { success: false, error: '更新备注失败' },
      { status: 500 }
    );
  }
}

// DELETE a tracked flight
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: '缺少航班ID' },
        { status: 400 }
      );
    }

    await db.trackedFlight.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete tracked flight:', error);
    return NextResponse.json(
      { success: false, error: '删除追踪航班失败' },
      { status: 500 }
    );
  }
}
