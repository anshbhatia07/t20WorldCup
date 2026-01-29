"""
WebSocket Live Updates
Provides real-time live match updates to connected clients
"""

import json
from datetime import datetime
from collections import defaultdict

class LiveUpdateManager:
    """Manages WebSocket connections and live updates"""
    
    def __init__(self):
        self.clients = defaultdict(list)  # {match_id: [client_ids]}
        self.subscriptions = {}  # {client_id: [match_ids]}
        self.last_update = {}  # {match_id: timestamp}
    
    def subscribe_client(self, client_id, match_id):
        """Subscribe a client to match updates"""
        self.clients[match_id].append(client_id)
        if client_id not in self.subscriptions:
            self.subscriptions[client_id] = []
        if match_id not in self.subscriptions[client_id]:
            self.subscriptions[client_id].append(match_id)
        
        return {'status': 'subscribed', 'client_id': client_id, 'match_id': match_id}
    
    def unsubscribe_client(self, client_id, match_id):
        """Unsubscribe a client from match updates"""
        if match_id in self.clients and client_id in self.clients[match_id]:
            self.clients[match_id].remove(client_id)
        
        if client_id in self.subscriptions and match_id in self.subscriptions[client_id]:
            self.subscriptions[client_id].remove(match_id)
        
        return {'status': 'unsubscribed', 'client_id': client_id, 'match_id': match_id}
    
    def get_subscribed_clients(self, match_id):
        """Get all clients watching a match"""
        return self.clients.get(match_id, [])
    
    def broadcast_update(self, match_id, update_data):
        """Broadcast an update to all clients watching this match"""
        clients = self.get_subscribed_clients(match_id)
        
        message = {
            'type': 'match_update',
            'match_id': match_id,
            'data': update_data,
            'timestamp': datetime.now().isoformat()
        }
        
        self.last_update[match_id] = datetime.now().isoformat()
        
        return {
            'clients_notified': len(clients),
            'message': message
        }
    
    def broadcast_player_update(self, match_id, player_id, stats):
        """Broadcast player stat update"""
        message = {
            'type': 'player_update',
            'match_id': match_id,
            'player_id': player_id,
            'stats': stats,
            'timestamp': datetime.now().isoformat()
        }
        
        clients = self.get_subscribed_clients(match_id)
        return {
            'clients_notified': len(clients),
            'message': message
        }
    
    def broadcast_scorecard(self, match_id, scorecard):
        """Broadcast full scorecard update"""
        message = {
            'type': 'scorecard_update',
            'match_id': match_id,
            'scorecard': scorecard,
            'timestamp': datetime.now().isoformat()
        }
        
        clients = self.get_subscribed_clients(match_id)
        return {
            'clients_notified': len(clients),
            'message': message
        }
    
    def broadcast_match_completion(self, match_id, result):
        """Notify all clients that match has ended"""
        message = {
            'type': 'match_complete',
            'match_id': match_id,
            'result': result,
            'timestamp': datetime.now().isoformat()
        }
        
        clients = self.get_subscribed_clients(match_id)
        
        # Clean up subscriptions for completed match
        for client_id in clients:
            self.unsubscribe_client(client_id, match_id)
        
        return {
            'clients_notified': len(clients),
            'message': message
        }
    
    def get_status(self):
        """Get manager status"""
        return {
            'active_matches': len(self.clients),
            'total_subscriptions': len(self.subscriptions),
            'matches': {
                match_id: {
                    'viewers': len(clients),
                    'last_update': self.last_update.get(match_id, 'Never')
                }
                for match_id, clients in self.clients.items()
            }
        }


class EventBus:
    """Event-driven architecture for live updates"""
    
    def __init__(self):
        self.listeners = defaultdict(list)
        self.event_history = []
    
    def subscribe(self, event_type, callback):
        """Subscribe to an event type"""
        self.listeners[event_type].append(callback)
    
    def unsubscribe(self, event_type, callback):
        """Unsubscribe from an event type"""
        if event_type in self.listeners and callback in self.listeners[event_type]:
            self.listeners[event_type].remove(callback)
    
    def emit(self, event_type, data):
        """Emit an event to all listeners"""
        event = {
            'type': event_type,
            'data': data,
            'timestamp': datetime.now().isoformat()
        }
        
        self.event_history.append(event)
        
        # Keep only last 1000 events
        if len(self.event_history) > 1000:
            self.event_history = self.event_history[-1000:]
        
        # Call all listeners
        for callback in self.listeners.get(event_type, []):
            try:
                callback(data)
            except Exception as e:
                print(f"Error calling listener for {event_type}: {e}")
        
        return event
    
    def get_history(self, event_type=None, limit=100):
        """Get event history"""
        if event_type:
            return [e for e in self.event_history if e['type'] == event_type][-limit:]
        return self.event_history[-limit:]


# Global instances
live_update_manager = LiveUpdateManager()
event_bus = EventBus()

# Define common events
EVENTS = {
    'MATCH_STARTED': 'match.started',
    'MATCH_COMPLETED': 'match.completed',
    'PLAYER_UPDATE': 'player.updated',
    'SCORECARD_UPDATE': 'scorecard.updated',
    'WICKET': 'play.wicket',
    'BOUNDARY': 'play.boundary',
    'POINTS_AWARDED': 'points.awarded'
}
