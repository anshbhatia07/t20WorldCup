import pandas as pd
import json

# Simulate the import logic
with open('data.json', 'r') as f:
    data = json.load(f)

players = data.get('players', [])
points_updated = 0

excel_file = pd.ExcelFile('player_points.xlsx')
sheet_names = excel_file.sheet_names
print(f"Total sheets: {len(sheet_names)}")

for sheet_name in sheet_names:
    df = pd.read_excel('player_points.xlsx', sheet_name=sheet_name)
    sheet_updated = 0
    
    for idx, row in df.iterrows():
        player_name = str(row['Player Name']).strip()
        points_value = row['Points']
        
        if not player_name or pd.isna(points_value):
            continue
        
        try:
            points = float(points_value)
        except:
            continue
        
        # Find and update player
        for player in players:
            if player.get('name', '').strip().lower() == player_name.lower():
                player['points'] = points
                points_updated += 1
                sheet_updated += 1
                break
    
    if sheet_updated > 0:
        print(f"  {sheet_name}: {sheet_updated} updates")

print(f"\nTotal updated: {points_updated}")
