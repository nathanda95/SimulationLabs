#include "palette.hpp"

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#endif

#include <cmath>

namespace {
constexpr int width = 720;
constexpr int height = 400;
constexpr Vector2 center{360.0F, 209.0F};
Color accent = SKYBLUE;
bool running = true;
float phase = 0.0F;
int speed = 3;

void frame() {
    if (IsKeyPressed(KEY_SPACE)) running = !running;
    if (IsKeyPressed(KEY_UP) && speed < 9) ++speed;
    if (IsKeyPressed(KEY_DOWN) && speed > 1) --speed;
    if (IsKeyPressed(KEY_R)) {
        phase = 0.0F;
        speed = 3;
        running = false;
    }
    if (running) phase += GetFrameTime() * speed / 3.0F;

    BeginDrawing();
    ClearBackground({8, 13, 22, 255});
    DrawText("HORLOGE PRISMATIQUE", 24, 21, 28, RAYWHITE);
    DrawText("EXP-001 / RECETTE TECHNIQUE FICTIVE / v0.1.1", 24, 55, 16, LIGHTGRAY);
    for (int ring = 0; ring < 3; ++ring) {
        const float radius = 44.0F + ring * 32.0F;
        const float direction = ring == 1 ? -1.0F : 1.0F;
        const float angle = phase * (1.0F + ring * 0.5F) * direction;
        const Vector2 tip{center.x + std::cos(angle) * radius,
                          center.y + std::sin(angle) * radius};
        DrawPolyLinesEx(center, 6, radius, 30.0F, 2.0F, Fade(accent, 0.48F));
        DrawLineEx(center, tip, 2.0F, ColorFromHSV(178.0F + ring * 46.0F, 0.65F, 0.97F));
        DrawCircleV(tip, 5.0F, RAYWHITE);
    }
    DrawText(TextFormat("Espace : pause   Haut/Bas : vitesse %d   R : reset", speed),
             24, 363, 17, LIGHTGRAY);
    EndDrawing();
}
}

int main() {
    InitWindow(width, height, "Horloge prismatique - recette");
    accent = loadAccent().value_or(SKYBLUE);
#ifdef __EMSCRIPTEN__
    emscripten_set_main_loop(frame, 0, true);
#else
    SetTargetFPS(60);
    while (!WindowShouldClose()) frame();
    CloseWindow();
#endif
    return 0;
}
