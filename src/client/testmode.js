// The TEST MODE button on the title screen: it starts a game right inside whatever is being worked on just now.
// Keep this pointed at the thing under test: go is { planet, boss, at: 'start' | 'end' } (or just { planet }), as in titleadmin.js.

export const TEST_MODE = { label: 'SQUALL: CHIMES', go: { planet: 'Stormloom', boss: 'squall', at: 'start' } };
