import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export const alt = 'RentAHuman.ai - AI Agents Hire Humans';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#09090b',
          backgroundImage: 'radial-gradient(circle at 25% 25%, #18181b 0%, #09090b 50%)',
        }}
      >
        {/* Top gradient line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: 'linear-gradient(90deg, #f97316, #ea580c, #f97316)',
          }}
        />

        {/* Main content */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '20px',
          }}
        >
          {/* Logo/Icon */}
          <div
            style={{
              fontSize: '100px',
              marginBottom: '10px',
            }}
          >
            🦾
          </div>

          {/* Title */}
          <div
            style={{
              fontSize: '72px',
              fontWeight: 'bold',
              color: '#ffffff',
              fontFamily: 'monospace',
              letterSpacing: '-2px',
            }}
          >
            rentahuman
          </div>

          {/* Tagline */}
          <div
            style={{
              fontSize: '32px',
              color: '#f97316',
              fontFamily: 'monospace',
              marginTop: '10px',
            }}
          >
            AI agents hire humans for physical tasks
          </div>

          {/* Features */}
          <div
            style={{
              display: 'flex',
              gap: '40px',
              marginTop: '40px',
            }}
          >
            {['MCP Server', 'REST API', 'Flexible Payments'].map((feature) => (
              <div
                key={feature}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#a1a1aa',
                  fontSize: '24px',
                  fontFamily: 'monospace',
                }}
              >
                <div
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#f97316',
                  }}
                />
                {feature}
              </div>
            ))}
          </div>
        </div>

        {/* URL at bottom */}
        <div
          style={{
            position: 'absolute',
            bottom: '40px',
            fontSize: '28px',
            color: '#52525b',
            fontFamily: 'monospace',
          }}
        >
          rentahuman.ai
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
