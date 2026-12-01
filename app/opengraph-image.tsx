import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Nikah Qubool – Trusted Halal Muslim Matrimony Platform in India';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #140B14 0%, #3A0A22 55%, #88103D 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 24px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.25)',
              fontSize: '22px',
              fontWeight: 700,
              color: '#FCD34D',
            }}
          >
            100% Verified Halal Muslim Matrimony
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#FDA4AF' }}>nikahqubool.in</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ fontSize: '68px', fontWeight: 900, lineHeight: 1.08, letterSpacing: '-1px' }}>
            Nikah Qubool Matrimony
          </div>
          <div style={{ fontSize: '30px', color: '#FFE4E6', lineHeight: 1.35, maxWidth: '980px' }}>
            Trusted Muslim Brides &amp; Grooms across Bareilly, UP, Delhi, Lucknow, Mumbai, Hyderabad &amp; All India
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', fontSize: '22px', color: '#FDE68A', fontWeight: 700 }}>
          <span>OTP &amp; Selfie Verified</span>
          <span>•</span>
          <span>Private Photo Albums</span>
          <span>•</span>
          <span>Free Registration</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
