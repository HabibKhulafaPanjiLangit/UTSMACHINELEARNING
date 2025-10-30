import { NextRequest, NextResponse } from 'next/server';

interface DataPoint {
  x: number;
  y: number;
}

interface RegressionResult {
  slope: number;
  intercept: number;
  r2: number;
  equation: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { data }: { data: DataPoint[] } = body;

    if (!data || !Array.isArray(data) || data.length < 2) {
      return NextResponse.json(
        { error: 'Minimal 2 data points diperlukan' },
        { status: 400 }
      );
    }

    // Validasi data
    const validData = data.filter(point => 
      typeof point.x === 'number' && 
      typeof point.y === 'number' && 
      !isNaN(point.x) && 
      !isNaN(point.y)
    );

    if (validData.length < 2) {
      return NextResponse.json(
        { error: 'Data tidak valid. Minimal 2 data points yang valid diperlukan' },
        { status: 400 }
      );
    }

    const n = validData.length;
    
    // Hitung sum yang diperlukan
    const sumX = validData.reduce((sum, point) => sum + point.x, 0);
    const sumY = validData.reduce((sum, point) => sum + point.y, 0);
    const sumXY = validData.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumX2 = validData.reduce((sum, point) => sum + point.x * point.x, 0);
    const sumY2 = validData.reduce((sum, point) => sum + point.y * point.y, 0);

    // Hitung slope (kemiringan) dan intercept
    const denominator = n * sumX2 - sumX * sumX;
    
    if (Math.abs(denominator) < 1e-10) {
      return NextResponse.json(
        { error: 'Tidak dapat menghitung regresi. Semua nilai X mungkin sama.' },
        { status: 400 }
      );
    }

    const slope = (n * sumXY - sumX * sumY) / denominator;
    const intercept = (sumY - slope * sumX) / n;

    // Hitung R-squared (koefisien determinasi)
    const meanY = sumY / n;
    const ssTotal = validData.reduce((sum, point) => sum + Math.pow(point.y - meanY, 2), 0);
    
    let ssResidual = 0;
    for (const point of validData) {
      const predicted = slope * point.x + intercept;
      ssResidual += Math.pow(point.y - predicted, 2);
    }

    const r2 = ssTotal > 0 ? 1 - (ssResidual / ssTotal) : 0;

    // Format persamaan
    const sign = intercept >= 0 ? '+' : '';
    const equation = `y = ${slope.toFixed(4)}x ${sign} ${intercept.toFixed(4)}`;

    const result: RegressionResult = {
      slope,
      intercept,
      r2,
      equation
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('Regression calculation error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan dalam perhitungan regresi' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Linear Regression API',
    usage: 'POST /api/regression dengan body { data: [{x: number, y: number}, ...] }'
  });
}