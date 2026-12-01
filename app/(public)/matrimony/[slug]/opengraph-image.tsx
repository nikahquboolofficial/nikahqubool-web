import { ImageResponse } from 'next/og';
import { parseMatrimonySlug } from '@/lib/seoCities';

export const runtime = 'edge';
export const alt = 'Verified Muslim Matrimony – Nikah Qubool';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function CityOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = parseMatrimonySlug(slug);
  const cityLabel = data.city ? `${data.city.name}, ${data.city.state}` : 'Pan-India';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 64px',
          background: 'linear-gradient(135deg, #140B14 0%, #340A20 52%, #7D0F38 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              padding: '10px 24px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.25)',
              fontSize: '22px',
              fontWeight: 700,
              color: '#FCD34D',
            }}
          >
            {cityLabel} • Verified Proposals
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#FDA4AF' }}>nikahqubool.in</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.8px' }}>
            {data.h1}
          </div>
          <div style={{ fontSize: '26px', color: '#FFE4E6', lineHeight: 1.38 }}>
            100% Mobile OTP &amp; Selfie Verified Muslim Brides &amp; Grooms with Private Photo Album Controls
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '20px', fontSize: '21px', color: '#FDE68A', fontWeight: 700 }}>
            <span>Sunni &amp; Shia</span>
            <span>•</span>
            <span>Private Photo Lock</span>
            <span>•</span>
            <span>Register Free</span>
          </div>
          <div
            style={{
              padding: '12px 26px',
              borderRadius: '999px',
              background: '#E21E5B',
              color: '#FFFFFF',
              fontSize: '22px',
              fontWeight: 800,
            }}
          >
            Nikah Qubool
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
