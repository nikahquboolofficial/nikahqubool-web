import { ImageResponse } from 'next/og';
import { getGuideBySlug } from '@/lib/seoGuides';

export const runtime = 'edge';
export const alt = 'Nikah Qubool Halal Matrimony Guide';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function BlogOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  const title = guide?.title || 'Nikah Qubool Halal Matrimony Guide';
  const category = guide?.category || 'Islamic Matchmaking Guide';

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
          background: 'linear-gradient(135deg, #140B14 0%, #310A1E 55%, #7E0F3A 100%)',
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
            {category}
          </div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#FDA4AF' }}>nikahqubool.in/blog</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: '50px', fontWeight: 900, lineHeight: 1.15 }}>{title}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '22px', color: '#FDE68A', fontWeight: 700 }}>
          <span>Nikah Qubool • Verified Halal Muslim Matrimony</span>
          <span>Free Registration</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
