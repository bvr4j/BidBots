import pygame
import requests
import threading
import math
import random

# ==========================================
# CLOUD CONFIGURATION & TELEMETRY
# ==========================================
API_URL = "https://bidbots.onrender.com/telemetry"
WAREHOUSE_ID = "8cee5e2b-17b8-4e63-ab7e-3a277a5a16f3" 

# ==========================================
# PYGAME ENGINE INITIALIZATION
# ==========================================
pygame.init()
WIDTH, HEIGHT = 1100, 750 
screen = pygame.display.set_mode((WIDTH, HEIGHT))
pygame.display.set_caption("BidBots AMR - Simulator")
clock = pygame.time.Clock()

# ==========================================
# TYPOGRAPHY & DARK THEME COLOR SPACE
# ==========================================
pygame.font.init()
font_xs = pygame.font.SysFont("Consolas", 10, bold=True)
font_sm = pygame.font.SysFont("Consolas", 11, bold=True)
font_lg = pygame.font.SysFont("Consolas", 14, bold=True)
font_xl = pygame.font.SysFont("Consolas", 22, bold=True)
font_chassis = pygame.font.SysFont("Consolas", 16, bold=True) 

# High-contrast, modern DARK UI palette
BG_COLOR = (15, 23, 42)          # Deep slate background
GRID_COLOR = (30, 41, 59)        # Subtle structural grid
PANEL_COLOR = (22, 32, 50)       # Dark HUD backdrop
TEXT_COLOR = (241, 245, 249)     # White/light gray data formatting
MUTED_TEXT = (148, 163, 184)     # Secondary slate text
HIGHLIGHT_TEXT = (56, 189, 248)  # Primary neon blue accents

# Semantic Logistics Palette
ROBOT_COLOR = (37, 99, 235)      # Deep Blue Chassis
LIDAR_COLOR = (255, 255, 255)    # White sensor indicator
PICKUP_COLOR = (245, 158, 11)    # Amber storage racks
DROPOFF_COLOR = (16, 185, 129)   # Emerald dispatch docks
CHARGE_COLOR = (236, 72, 153)    # Pink charging infrastructure
PATH_COLOR = (71, 85, 105)       # Singular intent vector line

# ==========================================
# WAREHOUSE INFRASTRUCTURE ZONES
# ==========================================
PICKUP_ZONES = [
    {"name": "A1", "x": 150, "y": 150}, {"name": "A2", "x": 150, "y": 280},
    {"name": "A3", "x": 150, "y": 410}, {"name": "A4", "x": 150, "y": 540},
    {"name": "B1", "x": 650, "y": 150}, {"name": "B2", "x": 650, "y": 280},
    {"name": "B3", "x": 650, "y": 410}, {"name": "B4", "x": 650, "y": 540}
]

DROPOFF_ZONES = [
    {"name": "DOCK N1", "x": 300, "y": 100}, {"name": "DOCK N2", "x": 500, "y": 100},
    {"name": "DOCK S1", "x": 300, "y": 650}, {"name": "DOCK S2", "x": 500, "y": 650}
]

CHARGING_ZONES = [
    {"name": "CHG-1", "x": 350, "y": 375}, {"name": "CHG-2", "x": 400, "y": 375},
    {"name": "CHG-3", "x": 450, "y": 375}
]

# ==========================================
# ASYNCHRONOUS TELEMETRY DISPATCH
# ==========================================
def send_telemetry(robot_id, x, y, state, battery):
    db_status = "idle"
    if state in ["TO_PICKUP", "TO_DROPOFF", "TO_CHARGE"]:
        db_status = "in_transit"
    elif state == "CHARGING":
        db_status = "charging"

    payload = {
        "robot_id": robot_id,
        "warehouse_id": WAREHOUSE_ID,
        "battery_level": battery,
        "current_x": round(x / 40.0, 2),
        "current_y": round(y / 40.0, 2),
        "status": db_status
    }
    try:
        # Pushed via threading to prevent rendering loop latency
        requests.post(API_URL, json=payload, timeout=2)
    except:
        pass 

def draw_hazard_stripes(surface, rect, color1, color2):
    """Generates precise hazard striping utilizing surface clipping."""
    pygame.draw.rect(surface, color1, rect)
    surface.set_clip(rect)
    for i in range(-rect.height, rect.width, 15):
        pygame.draw.line(surface, color2, 
                         (rect.left + i, rect.bottom), 
                         (rect.left + i + rect.height, rect.top), 4)
    surface.set_clip(None)
    pygame.draw.rect(surface, PATH_COLOR, rect, 2) 

# ==========================================
# AGENT KINEMATICS & STATE MACHINE
# ==========================================
class Robot:
    def __init__(self, r_id, start_x, start_y):
        self.id = r_id
        # Extract operational integer for centered chassis rendering
        self.num_id = str(int(self.id.split("-")[1])) 
        self.x = start_x
        self.y = start_y
        self.radius = 16
        self.speed = 2.0
        self.target = None
        self.state = "IDLE"
        self.pause_timer = 0
        self.battery = 100 
        self.angle = 0
        self.task_type = "None"

    def apply_kinematic_separation(self, all_bots):
        """
        Executes strict position-based dynamics with tangential side-stepping 
        to break head-on deadlocks.
        """
        padding = 5 
        min_dist = (self.radius * 2) + padding

        for other in all_bots:
            if other.id != self.id:
                dx = self.x - other.x
                dy = self.y - other.y
                dist = math.hypot(dx, dy)

                if 0 < dist < min_dist:
                    overlap = min_dist - dist
                    
                    # Normal vector (direct push-back)
                    nx = dx / dist
                    ny = dy / dist
                    
                    # Tangent vector (orthogonal side-step)
                    tx = -ny
                    ty = nx
                    
                    # Combine outward push (60%) with a side-step (40%)
                    self.x += (nx * 0.6 + tx * 0.4) * (overlap / 2)
                    self.y += (ny * 0.6 + ty * 0.4) * (overlap / 2)
                    other.x -= (nx * 0.6 + tx * 0.4) * (overlap / 2)
                    other.y -= (ny * 0.6 + ty * 0.4) * (overlap / 2)

    def move(self, all_bots):
        # 1. Processing Loading/Unloading/Charging Delays
        if self.pause_timer > 0:
            self.pause_timer -= 1
            if self.pause_timer == 0:
                if self.state == "CHARGING":
                    self.battery = 100
                    self.target = None
                    self.state = "IDLE"
                    self.task_type = "None"
                elif self.state == "TO_PICKUP":
                    claimed = [b.target["name"] for b in all_bots if b.target and b.id != self.id]
                    avail = [d for d in DROPOFF_ZONES if d["name"] not in claimed]
                    self.target = random.choice(avail) if avail else random.choice(DROPOFF_ZONES)
                    self.state = "TO_DROPOFF"
                elif self.state == "TO_DROPOFF":
                    self.target = None
                    self.state = "IDLE"
                    self.task_type = "None"
            
            # Kinematic enforcement persists even during static pauses
            self.apply_kinematic_separation(all_bots)
            return

        # 2. Dynamic Task Allocation
        if self.target is None:
            claimed = [b.target["name"] for b in all_bots if b.target and b.id != self.id]
            avail_racks = [r for r in PICKUP_ZONES if r["name"] not in claimed]
            
            if self.battery < 30 or not avail_racks:
                avail_chargers = [c for c in CHARGING_ZONES if c["name"] not in claimed]
                self.target = random.choice(avail_chargers) if avail_chargers else CHARGING_ZONES[0]
                self.state = "TO_CHARGE"
                self.task_type = "None"
            else:
                self.target = random.choice(avail_racks)
                self.state = "TO_PICKUP"
                # Dynamically instantiate payload profile
                self.task_type = random.choice(["Light Task", "Heavy Task"])

        # 3. Apply Hard Constraints prior to vector progression
        self.apply_kinematic_separation(all_bots)

       # 4. Standard Navigational Vector Math
        dx = self.target["x"] - self.x
        dy = self.target["y"] - self.y
        dist = math.hypot(dx, dy)
        self.angle = math.atan2(dy, dx)

        if dist > 5:
            self.x += self.speed * (dx / dist)
            self.y += self.speed * (dy / dist)
            
            # Differential battery drain based on active task
            drain_rate = 0.06 if self.task_type == "Heavy Task" else 0.02
            self.battery -= drain_rate
            if self.battery < 0: 
                self.battery = 0
        else:
            if self.state in ["TO_PICKUP", "TO_DROPOFF"]:
                self.pause_timer = 60

    def draw(self, surface):
        # 1. Pathcasting: Single distinct intent vector
        if self.target is not None:
            pygame.draw.line(surface, PATH_COLOR, (self.x, self.y), (self.target["x"], self.target["y"]), 2)
            
        # 2. Geometric Rendering (Dark Shadow and Chassis)
        pygame.draw.circle(surface, (10, 15, 25), (int(self.x) + 3, int(self.y) + 3), self.radius) 
        pygame.draw.circle(surface, ROBOT_COLOR, (int(self.x), int(self.y)), self.radius)
        
        # 3. Dynamic Bounding Box Centering for Alphanumeric ID
        id_text = font_chassis.render(self.num_id, True, (255, 255, 255))
        id_rect = id_text.get_rect(center=(int(self.x), int(self.y)))
        surface.blit(id_text, id_rect)

        # 4. State Indicator Light
        status_color = (34, 197, 94) if self.state == "TO_DROPOFF" else (249, 115, 22)
        if self.state == "CHARGING": status_color = CHARGE_COLOR
        pygame.draw.circle(surface, status_color, (int(self.x) + 10, int(self.y) - 10), 4)
        pygame.draw.circle(surface, (255, 255, 255), (int(self.x) + 10, int(self.y) - 10), 4, 1)

# ==========================================
# SYSTEM INITIALIZATION
# ==========================================
bots = [
    Robot("BOT-001", 350, 375), 
    Robot("BOT-002", 400, 375), 
    Robot("BOT-003", 450, 375)
]

running = True
frame_count = 0

# ==========================================
# MAIN RENDERING LOOP
# ==========================================
while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False

    screen.fill(BG_COLOR)
    
    # Render Structural Overlay
    for x in range(0, 800, 40): pygame.draw.line(screen, GRID_COLOR, (x, 0), (x, HEIGHT))
    for y in range(0, HEIGHT, 40): pygame.draw.line(screen, GRID_COLOR, (0, y), (800, y))

    # Render Infrastructure: Storage Racks
    for zone in PICKUP_ZONES:
        rect = pygame.Rect(zone["x"] - 25, zone["y"] - 25, 50, 50)
        pygame.draw.rect(screen, (69, 45, 10), rect) # Dark amber base
        pygame.draw.rect(screen, PICKUP_COLOR, rect, 2, border_radius=3)
        pygame.draw.line(screen, PICKUP_COLOR, (rect.left, rect.centery), (rect.right, rect.centery), 1)
        text = font_sm.render(zone["name"], True, TEXT_COLOR)
        screen.blit(text, (zone["x"] - 15, zone["y"] - 40))

    # Render Infrastructure: Dispatch Docks
    for dock in DROPOFF_ZONES:
        rect = pygame.Rect(dock["x"] - 40, dock["y"] - 25, 80, 50)
        draw_hazard_stripes(screen, rect, (6, 78, 59), DROPOFF_COLOR) # Dark emerald base
        dock_text = font_sm.render(dock["name"], True, TEXT_COLOR)
        screen.blit(dock_text, (dock["x"] - 25, dock["y"] - 40))

    # Render Infrastructure: Charging Pads
    for zone in CHARGING_ZONES:
        rect = pygame.Rect(zone["x"] - 20, zone["y"] - 20, 40, 40)
        pygame.draw.rect(screen, (80, 20, 50), rect, border_radius=20) # Dark pink base
        pygame.draw.rect(screen, CHARGE_COLOR, rect, 2, border_radius=20)
        pygame.draw.circle(screen, CHARGE_COLOR, (zone["x"], zone["y"]), 5)

    # Execute Kinematics and Draw Agents
    for bot in bots:
        bot.move(bots)
        bot.draw(screen)

    # ==========================================
    # HEADS-UP DISPLAY (HUD) METRICS PANEL
    # ==========================================
    pygame.draw.rect(screen, PANEL_COLOR, (800, 0, 300, HEIGHT))
    pygame.draw.line(screen, GRID_COLOR, (800, 0), (800, HEIGHT), 2)
    
    # Project Branding
    title = font_xl.render("BidBots SWARM", True, HIGHLIGHT_TEXT)
    screen.blit(title, (820, 20))
    subtitle = font_sm.render("AMR MESH OS v1.0", True, MUTED_TEXT)
    screen.blit(subtitle, (820, 45))
    
    y_offset = 90
    for bot in bots:
        b_color = (34, 197, 94) if bot.battery > 30 else (239, 68, 68)
        
        # Project dynamic task weight onto UI alongside ID
        header = f"ROBOT {bot.num_id} | {bot.task_type}"
        screen.blit(font_lg.render(header, True, HIGHLIGHT_TEXT), (820, y_offset))
        
        status_msg = f"State: {bot.state}"
        screen.blit(font_sm.render(status_msg, True, MUTED_TEXT), (820, y_offset + 20))
        
        # Telemetry Battery Indicator
        pygame.draw.rect(screen, (51, 65, 85), (820, y_offset + 40, 240, 10)) # Dark slate empty bar
        pygame.draw.rect(screen, b_color, (820, y_offset + 40, 240 * (bot.battery/100), 10))
        screen.blit(font_xs.render(f"{bot.battery}%", True, TEXT_COLOR), (1070, y_offset + 40))
        
        y_offset += 80

    # Threaded API execution to maintain render synchronization
    if frame_count % 60 == 0:
        for bot in bots:
            threading.Thread(target=send_telemetry, args=(bot.id, bot.x, bot.y, bot.state, bot.battery)).start()

    # Buffer flip and tick rate enforcement
    pygame.display.flip()
    clock.tick(60)
    frame_count += 1

pygame.quit()