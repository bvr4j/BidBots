const BASE_URL = 'https://bidbots.onrender.com'; 

export const api = {
    // 1. Check's if the Python backend is awake
    checkSystemStatus: async () => {
        try {
            const response = await fetch(`${BASE_URL}/status`);
            return await response.json();
        } catch (error) {
            console.error("Backend connection failed:", error);
            return null;
        }
    },

    // 2. Template for Worker Button POST requests
    updateTaskStatus: async (taskId: string, status: string) => {
        try {
            const response = await fetch(`${BASE_URL}/task/update`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ task_id: taskId, status: status }), 
            });
            return await response.json();
        } catch (error) {
            console.error("Failed to update task:", error);
            return null;
        }
    },

    // 3. Task Upload Format
    uploadTask: async (taskData: {
        warehouse_id: string;
        package_id: string;
        pickup_x: number;
        pickup_y: number;
        dropoff_x: number;
        dropoff_y: number;
    }) => {
        try {
            const response = await fetch(`${BASE_URL}/tasks/upload`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(taskData),
            });
            return await response.json();
        } catch (error) {
            console.error("Task upload failed:", error);
            return null;
        }
    }
};