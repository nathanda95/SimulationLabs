#include <stdio.h>
#include "raylib.h"

int main() {
    InitWindow(800, 600, "My Game");
    SetTargetFPS(60);
    while (!WindowShouldClose()) {
        BeginDrawing();
        DrawText("Hello, World!", 190, 200, 20, LIGHTGRAY);
        EndDrawing();
    }
    printf("Hello, World!\n");
    CloseWindow();
    return 0;
}