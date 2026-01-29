#!/usr/bin/env python3
"""
Generate a sample Excel template for player points import.
Run this once to create player_points.xlsx with all player names.
"""

import json
import pandas as pd

# Load players from data.json
with open('data.json', 'r') as f:
    data = json.load(f)

players = data.get('players', [])

# Create DataFrame with player names and empty points column
df_data = {
    'Player Name': [p.get('name', '') for p in players],
    'Points': [p.get('points', 0) for p in players]
}

df = pd.DataFrame(df_data)

# Save to Excel
excel_path = 'player_points.xlsx'
df.to_excel(excel_path, index=False)

print(f"✓ Created {excel_path} with {len(df)} players")
print(f"✓ Edit the 'Points' column and save to update player points on the website")
print(f"✓ Then POST to /api/points/import-from-excel to sync")
