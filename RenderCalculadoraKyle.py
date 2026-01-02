import tkinter as tk
from tkinter import ttk, messagebox
from datetime import datetime, timedelta

# --- Definición de colores ---
COLOR_BACKGROUND_DARK = "#4F5E68"
COLOR_ACCENT_YELLOW = "#E5D54F"
COLOR_BUTTON_RED = "#AA3C45"
COLOR_TEXT_WHITE = "#FFFFFF" 

def calculate_render_time():
    """Calcula y muestra el tiempo total de renderizado y la hora de finalización."""
    try:
        # --- Obtención de valores ---
        time_per_frame_val = float(time_per_frame_entry.get())
        time_per_frame_unit = time_per_frame_unit_var.get()
        num_frames = int(num_frames_entry.get())
        num_machines = int(num_machines_entry.get())

        # --- Conversión a Segundos (Soporte para hr, min, sec) ---
        if time_per_frame_unit == "min":
            time_per_frame_seconds = time_per_frame_val * 60
        elif time_per_frame_unit == "hr":
            time_per_frame_seconds = time_per_frame_val * 3600
        else: # Asume "sec"
            time_per_frame_seconds = time_per_frame_val

        # --- Cálculo del tiempo total ---
        # Fórmula: (Tiempo por frame * Total de frames) / Número de máquinas
        total_render_seconds = (time_per_frame_seconds * num_frames) / num_machines
        
        # --- Conversión del resultado a H:M:S ---
        hours, remainder = divmod(total_render_seconds, 3600)
        minutes, seconds = divmod(remainder, 60)

        total_render_time_label.config(text=f"{int(hours)}h {int(minutes)}m {int(seconds)}s")

        # --- Cálculo de la hora de finalización ---
        start_time_str = start_time_entry.get()
        start_time_obj = datetime.strptime(start_time_str, "%m/%d/%Y %H:%M %p")
        finish_time_obj = start_time_obj + timedelta(seconds=total_render_seconds)
        
        finish_time_entry.config(state="normal")
        finish_time_entry.delete(0, tk.END)
        finish_time_entry.insert(0, finish_time_obj.strftime("%m/%d/%Y %H:%M %p"))
        finish_time_entry.config(state="readonly")

    except ValueError:
        messagebox.showerror("Error", "Por favor, ingresa valores numéricos válidos en los campos.")
    except Exception as e:
        messagebox.showerror("Error", f"Ocurrió un error en el cálculo: {e}")

# ----------------------------------------------------------------------

# --- Configuración de la ventana principal ---
root = tk.Tk()
root.title("Calculadora de Render")
root.geometry("400x550") # Se redujo la altura al quitar los radio buttons
root.configure(bg=COLOR_BACKGROUND_DARK)

# --- Estilo (theme, luego personalización) ---
style = ttk.Style(root)
style.theme_use("clam") 

# --- Personalización de colores ---
style.configure("TFrame", background=COLOR_BACKGROUND_DARK)
style.configure("TLabel", background=COLOR_BACKGROUND_DARK, foreground=COLOR_ACCENT_YELLOW) 
style.configure("TRadiobutton", background=COLOR_BACKGROUND_DARK, foreground=COLOR_TEXT_WHITE)
style.map("TRadiobutton",
          background=[('active', COLOR_BACKGROUND_DARK), ('selected', COLOR_BACKGROUND_DARK)],
          foreground=[('active', COLOR_ACCENT_YELLOW), ('selected', COLOR_ACCENT_YELLOW)])
style.configure("TEntry", fieldbackground=COLOR_TEXT_WHITE, foreground="black")

# Botones (color rojo con texto blanco)
style.configure("TButton",
                background=COLOR_BUTTON_RED,
                foreground=COLOR_TEXT_WHITE,
                font=('Arial', 10, 'bold'),
                padding=10)
style.map("TButton",
          background=[('active', '#CC4E5A')]) 

# Estilo para los OptionMenu
style.configure("TOptionMenu",
                background=COLOR_BACKGROUND_DARK,
                foreground=COLOR_TEXT_WHITE,
                arrowcolor=COLOR_ACCENT_YELLOW)
style.map("TOptionMenu",
          background=[('active', '#5E707D')],
          foreground=[('active', COLOR_ACCENT_YELLOW)])

# ----------------------------------------------------------------------
# --- Frame principal ---
main_frame = ttk.Frame(root, padding="15")
main_frame.pack(fill=tk.BOTH, expand=True)

# *** SE ELIMINÓ LA SECCIÓN DE RADIO BUTTONS ***

# ----------------------------------------------------------------------
## ⏱️ Time per frame (hr/min/sec)

ttk.Label(main_frame, text="Time per frame").pack(anchor=tk.W, pady=(10,0))
time_per_frame_frame = ttk.Frame(main_frame)
time_per_frame_frame.pack(fill=tk.X)

time_per_frame_entry = ttk.Entry(time_per_frame_frame)
time_per_frame_entry.pack(side=tk.LEFT, fill=tk.X, expand=True)

time_per_frame_unit_var = tk.StringVar(value="min")
time_per_frame_unit_menu = ttk.OptionMenu(time_per_frame_frame, time_per_frame_unit_var, "min", "sec", "min", "hr") 
time_per_frame_unit_menu.pack(side=tk.RIGHT)

# ----------------------------------------------------------------------
## 🖼️ Number of frames

ttk.Label(main_frame, text="Number of frames").pack(anchor=tk.W, pady=(10,0))
num_frames_entry = ttk.Entry(main_frame)
num_frames_entry.pack(fill=tk.X)

# ----------------------------------------------------------------------
## 🖥️ Number of machines

ttk.Label(main_frame, text="Number of machines").pack(anchor=tk.W, pady=(10,0))
num_machines_entry = ttk.Entry(main_frame)
num_machines_entry.pack(fill=tk.X)

# ----------------------------------------------------------------------
## 🏁 Resultados y Tiempo

ttk.Label(main_frame, text="Total render time").pack(anchor=tk.W, pady=(10,0))
total_render_time_label = ttk.Label(main_frame, text="") 
total_render_time_label.pack(anchor=tk.W, fill=tk.X)

ttk.Label(main_frame, text="Start time").pack(anchor=tk.W, pady=(10,0))
start_time_entry = ttk.Entry(main_frame)
start_time_entry.pack(fill=tk.X)
start_time_entry.insert(0, datetime.now().strftime("%m/%d/%Y %I:%M %p")) # Corregido a %I:%M %p para formato 12h AM/PM

ttk.Label(main_frame, text="Finish time").pack(anchor=tk.W, pady=(10,0))
finish_time_entry = ttk.Entry(main_frame)
finish_time_entry.pack(fill=tk.X)
finish_time_entry.config(state="readonly") 

# ----------------------------------------------------------------------
## 🧮 Botón

calculate_button = ttk.Button(main_frame, text="Calcular", command=calculate_render_time)
calculate_button.pack(pady=20)

root.mainloop()