const panel = {
    position: 'absolute',
    bottom: 16,
    left: '50%',
    transform: 'translateX(-50%)',
    width: 'min(360px, 85vw)',
    boxSizing: 'border-box',
    background: 'rgba(8,15,25,.75)',
    border: '1px solid #345',
    borderRadius: 4,
    padding: 10,
    color: '#d8e5ef',
    font: '10px Arial',
    pointerEvents: 'auto'
};

export default function SeaLevelPanel({
    visible = false,
    value = 0,
    onChange
}) {
    if (!visible) return null;

    return (
        <div style={panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
                <b style={{ color: '#6f91aa' }}>SEA LEVEL CONTROL</b>
                <b style={{ color: '#55b9e8' }}>{Number(value).toLocaleString('en-US')} m</b>
            </div>
            <input
                type="range"
                min="0"
                max="9000"
                step="10"
                value={value}
                onChange={event => onChange?.(Number(event.target.value))}
                style={{ width: '100%', accentColor: '#35aee8', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#8198aa', fontSize: 9, marginTop: 5 }}>
                <span>0 m</span>
                <span>9.000 m</span>
            </div>
        </div>
    );
}
