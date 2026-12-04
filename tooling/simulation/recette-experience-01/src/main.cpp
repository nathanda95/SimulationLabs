#include "raylib.h"

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#endif

#include <cmath>

namespace {
constexpr int width = 720;
constexpr int height = 400;
constexpr Color background{8, 13, 22, 255};
constexpr bool lighthouse = RECIPE_SCENE == 0;
bool playing = true;
float time = 0.0F;
int speed = 4;

void drawLighthouse() {
    constexpr Vector2 center{360.0F, 205.0F};
    DrawCircleV(center, 16.0F, RAYWHITE);
    for (int beam = 0; beam < 5; ++beam) {
        const float angle = time + beam * 1.256637F;
        const Vector2 end{
            center.x + 150.0F * std::cos(angle),
            center.y + 150.0F * std::sin(angle),
        };
        DrawLineEx(center, end, 5.0F, SKYBLUE);
        DrawCircleV(end, 10.0F, SKYBLUE);
    }
}

void drawRibbons() {
    for (int ribbon = 0; ribbon < 7; ++ribbon) {
        const float baseline = 90.0F + ribbon * 40.0F;
        const auto color = ColorFromHSV(248.0F + ribbon * 12.0F, 0.55F, 0.95F);
        auto y = [&](int x) {
            return baseline + 22.0F * std::sin(x / 82.0F + time + ribbon * 0.8F);
        };
        for (int x = 20; x < width - 20; x += 4) {
            DrawLineEx({static_cast<float>(x), y(x)},
                       {static_cast<float>(x + 4), y(x + 4)}, 3.0F, color);
        }
    }
}

void frame() {
    if (IsKeyPressed(KEY_SPACE)) playing = !playing;
    if (IsKeyPressed(KEY_UP) && speed < 10) ++speed;
    if (IsKeyPressed(KEY_DOWN) && speed > 1) --speed;
    if (IsKeyPressed(KEY_R)) {
        time = 0.0F;
        speed = 4;
        playing = false;
    }
    if (playing) time += GetFrameTime() * speed / 4.0F;
    BeginDrawing();
    ClearBackground(background);
    DrawText(lighthouse ? "PHARE CHROMATIQUE" : "MAREE DE RUBANS", 20, 18, 27, RAYWHITE);
    DrawText(lighthouse ? "DEMO DU COURS - RECETTE FICTIVE"
                        : "MA SIMULATION - RECETTE FICTIVE", 20, 50, 16, LIGHTGRAY);
    if constexpr (lighthouse) drawLighthouse();
    else drawRibbons();
    DrawText(TextFormat("Espace : pause/reprise   Haut/Bas : vitesse %d   R : reset", speed),
             20, 367, 16, RAYWHITE);
    EndDrawing();
}
}

int main() {
    InitWindow(width, height, lighthouse ? "Phare chromatique" : "Maree de rubans");
#ifdef __EMSCRIPTEN__
    emscripten_set_main_loop(frame, 0, true);
#else
    SetTargetFPS(60);
    while (!WindowShouldClose()) frame();
    CloseWindow();
#endif
    return 0;
}
