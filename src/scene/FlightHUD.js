
import { useState } from 'react';
import NavBall from './NavBall';

const TIME_WARP_LEVELS = [1, 5, 10, 50, 100, 1000, 10000, 100000];

export default function FlightHUD({
    telemetry = {},
    speed = 1,
    direction = 1,
    paused = false,
    nearPlanet = false,
    onTimeWarpChange,
    setTimeWarp
}) {
    const [hudOpen, setHudOpen] = useState(true);

    const changeTimeWarp = onTimeWarpChange || setTimeWarp;

    const maximumSpeed = nearPlanet ? 1000 : 100000;
    const currentSpeed = Math.min(speed, maximumSpeed);

    const availableLevels = TIME_WARP_LEVELS.filter(
        level => level <= maximumSpeed
    );

    const currentIndex = availableLevels.indexOf(currentSpeed);

    const canDecrease = currentIndex > 0;
    const canIncrease =
        currentIndex >= 0 &&
        currentIndex < availableLevels.length - 1;

    function decreaseSpeed() {
        if (!canDecrease || !changeTimeWarp) return;

        changeTimeWarp(availableLevels[currentIndex - 1]);
    }

    function increaseSpeed() {
        if (!canIncrease || !changeTimeWarp) return;

        changeTimeWarp(availableLevels[currentIndex + 1]);
    }

    function selectSpeed(level) {
        if (!changeTimeWarp || level > maximumSpeed) return;

        changeTimeWarp(level);
    }

    return (
        <div style={styles.hudRoot}>

            {/* TIME WARP */}
            <div style={styles.timeWarpCompact}>

                <div style={styles.compactHeader}>
                    <span>TIME WARP</span>

                    <strong>
                        {currentSpeed.toLocaleString('en-US')}x
                    </strong>
                </div>

                <div style={styles.compactControls}>

                    <button
                        onClick={decreaseSpeed}
                        disabled={!canDecrease}
                        style={{
                            ...styles.compactArrow,
                            opacity: canDecrease ? 1 : 0.25
                        }}
                        title="Slow down (Z)"
                    >
                        ‹
                    </button>

                    <div style={styles.compactLevels}>
                        {TIME_WARP_LEVELS.map(level => {
                            const disabled = level > maximumSpeed;
                            const active = level === currentSpeed;

                            return (
                                <button
                                    key={level}
                                    disabled={disabled}
                                    onClick={() => selectSpeed(level)}
                                    style={{
                                        ...styles.compactLevel,
                                        ...(active
                                            ? styles.compactActive
                                            : {}),
                                        opacity: disabled ? 0.2 : 1
                                    }}
                                >
                                    {level >= 1000
                                        ? `${level / 1000}k`
                                        : level}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        onClick={increaseSpeed}
                        disabled={!canIncrease}
                        style={{
                            ...styles.compactArrow,
                            opacity: canIncrease ? 1 : 0.25
                        }}
                        title="Speed up (X)"
                    >
                        ›
                    </button>

                </div>

                {nearPlanet && (
                    <div style={styles.warpWarning}>
                        PLANETARY PROXIMITY · MAX 1000x
                    </div>
                )}

            </div>

            {/* INSTRUMENT PANEL */}
            <div style={styles.instrumentPanel}>

                {/* PANEL HEADER */}
                <div style={styles.instrumentHeader}>

                    <div style={styles.headerTitle}>
                        FLIGHT INSTRUMENTS
                    </div>

                    <button
                        onClick={() => setHudOpen(open => !open)}
                        style={styles.hudToggle}
                        title={hudOpen ? 'Hide instruments' : 'Show instruments'}
                    >
                        {hudOpen ? '−' : '+'}
                    </button>

                </div>

                {/* COLLAPSIBLE CONTENT */}
                <div
                    style={{
                        ...styles.hudContent,
                        opacity: hudOpen ? 1 : 0,
                        maxHeight: hudOpen ? 500 : 0,
                        transform: hudOpen
                            ? 'translateY(0)'
                            : 'translateY(12px)',
                        pointerEvents: hudOpen ? 'auto' : 'none'
                    }}
                    aria-hidden={!hudOpen}
                >

                    {/* FLIGHT DATA */}
                    <div style={styles.telemetry}>

                        <div style={styles.sectionTitle}>
                            TELEMETRY
                        </div>

                        <DataRow
                            label="REFERENCE"
                            value={telemetry.reference || 'SPACE'}
                        />

                        <DataRow
                            label="VELOCITY"
                            value={formatSpeed(telemetry.velocity)}
                        />

                        <DataRow
                            label="ALTITUDE"
                            value={formatAltitude(telemetry.altitude)}
                        />

                        <DataRow
                            label="HEADING"
                            value={`${formatNumber(telemetry.heading)}°`}
                        />

                        <DataRow
                            label="PITCH"
                            value={`${formatNumber(telemetry.pitch)}°`}
                        />

                        <div style={styles.statusRow}>
                            <span>FLIGHT STATUS</span>

                            <strong
                                style={{
                                    color: paused ? '#e5ad58' : '#80d6a0'
                                }}
                            >
                                {paused ? 'PAUSED' : 'ACTIVE'}
                            </strong>
                        </div>

                    </div>

                    {/* NAVBALL */}
                    <div style={styles.navBallSection}>

                        <div style={styles.sectionTitle}>
                            NAVIGATION
                        </div>

                        <NavBall
                            upLocal={telemetry.upLocal}
                            progradeLocal={telemetry.progradeLocal}
                            targetLocal={telemetry.targetLocal}
                            referenceName={telemetry.reference || 'SPACE'}
                        />

                        <div style={styles.navLegend}>
                            <span><b style={{ color: '#70d7a0' }}>P</b> PROGRADE</span>
                            <span><b style={{ color: '#e6a05d' }}>T</b> TARGET</span>
                        </div>

                    </div>

                </div>
            </div>

        </div>
    );
}


/* TELEMETRY ROW */
function DataRow({ label, value }) {
    return (
        <div style={styles.dataRow}>
            <span style={styles.dataLabel}>{label}</span>
            <strong style={styles.dataValue}>{value}</strong>
        </div>
    );
}


/* FORMATTING */
function formatNumber(value) {
    if (!Number.isFinite(value)) return '0.0';

    return value.toLocaleString('en-US', {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1
    });
}

function formatSpeed(value) {
    if (!Number.isFinite(value)) return '0.0 km/s';

    return `${formatNumber(value)} km/s`;
}

function formatAltitude(value) {
    if (!Number.isFinite(value)) return '0 km';

    return `${value.toLocaleString('en-US', {
        maximumFractionDigits: 1
    })} km`;
}


/* STYLES */
const styles = {

    hudRoot: {
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        fontFamily: 'Arial, sans-serif',
        color: '#d8e5ef',
        zIndex: 10
    },

    /* TIME WARP */

    timeWarpCompact: {
        position: 'absolute',
        top: 16,
        left: 16,
        width: 270,
        padding: '7px 9px',
        background: 'rgba(8, 15, 25, 0.65)',
        border: '1px solid rgba(140, 180, 210, 0.18)',
        borderRadius: 3,
        pointerEvents: 'auto',
        backdropFilter: 'blur(3px)'
    },

    compactHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
        color: '#91a9bd',
        fontSize: 9,
        letterSpacing: 1.3
    },

    compactControls: {
        display: 'flex',
        alignItems: 'center',
        gap: 5
    },

    compactArrow: {
        padding: '0 4px',
        border: 'none',
        background: 'transparent',
        color: '#b8cbd9',
        fontSize: 21,
        lineHeight: '18px',
        cursor: 'pointer',
        pointerEvents: 'auto'
    },

    compactLevels: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flex: 1,
        gap: 2
    },

    compactLevel: {
        padding: '4px 3px',
        border: 'none',
        borderRadius: 2,
        background: 'transparent',
        color: '#8fa6b9',
        fontSize: 9,
        cursor: 'pointer',
        pointerEvents: 'auto'
    },

    compactActive: {
        background: 'rgba(90, 155, 200, 0.35)',
        color: '#ffffff',
        fontWeight: 'bold'
    },

    warpWarning: {
        marginTop: 6,
        color: '#e6ad63',
        fontSize: 8,
        letterSpacing: 0.8
    },

    /* INSTRUMENT PANEL */

    instrumentPanel: {
        position: 'absolute',
        left: 16,
        bottom: 16,
        width: 245,
        padding: 10,
        background: 'rgba(8, 15, 25, 0.72)',
        border: '1px solid rgba(140, 180, 210, 0.2)',
        borderRadius: 4,
        backdropFilter: 'blur(4px)',
        pointerEvents: 'auto'
    },

    instrumentHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 24
    },

    headerTitle: {
        color: '#91a9bd',
        fontSize: 10,
        letterSpacing: 1.5,
        fontWeight: 'bold'
    },

    hudToggle: {
        width: 25,
        height: 22,
        background: 'rgba(8, 15, 25, 0.8)',
        color: '#b8cbd9',
        border: '1px solid rgba(140, 180, 210, 0.25)',
        borderRadius: 3,
        cursor: 'pointer',
        fontSize: 16,
        lineHeight: '16px',
        pointerEvents: 'auto'
    },

    hudContent: {
        overflow: 'hidden',
        transition: 'opacity 0.3s ease, max-height 0.35s ease, transform 0.3s ease',
        transformOrigin: 'top'
    },

    telemetry: {
        paddingTop: 10
    },

    sectionTitle: {
        color: '#6f91aa',
        fontSize: 9,
        letterSpacing: 1.5,
        marginBottom: 8,
        paddingBottom: 5,
        borderBottom: '1px solid rgba(140, 180, 210, 0.15)'
    },

    dataRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '4px 0',
        fontSize: 10
    },

    dataLabel: {
        color: '#8198aa',
        letterSpacing: 0.7
    },

    dataValue: {
        color: '#e0edf5',
        fontSize: 11,
        fontWeight: 500,
        fontVariantNumeric: 'tabular-nums'
    },

    statusRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 6,
        paddingTop: 7,
        borderTop: '1px solid rgba(140, 180, 210, 0.15)',
        color: '#8198aa',
        fontSize: 9,
        letterSpacing: 0.7
    },

    navBallSection: {
        marginTop: 13,
        paddingTop: 9,
        borderTop: '1px solid rgba(140, 180, 210, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
    },

    navLegend: {
        display: 'flex',
        justifyContent: 'center',
        gap: 15,
        marginTop: 7,
        color: '#91a9bd',
        fontSize: 8,
        letterSpacing: 0.6
    }
};
