#include "palette.hpp"

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#endif

namespace {
std::optional<Color> accent;

void drawFrame() {
    BeginDrawing();
    ClearBackground(Color{12, 19, 34, 255});
    DrawCircle(480, 250, 58, accent.value_or(MAGENTA));
    DrawText("DEMONSTRATION TECHNIQUE · RAYLIB", 32, 32, 22, RAYWHITE);
    DrawText(accent ? "Ressource chargee" : "Ressource indisponible", 32, 490, 20, RAYWHITE);
    EndDrawing();
}
}

int main() {
    InitWindow(960, 540, "SimulationLabs - Demonstration technique");
    accent = loadAccent();
#ifdef __EMSCRIPTEN__
    emscripten_set_main_loop(drawFrame, 0, true);
#else
    SetTargetFPS(60);
    while (!WindowShouldClose()) drawFrame();
    CloseWindow();
#endif
    return 0;
}
