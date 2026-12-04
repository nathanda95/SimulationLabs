#include "palette.hpp"

#include <fstream>

std::optional<Color> loadAccent() {
    std::ifstream input("assets/palette/accent.txt");
    int red{}, green{}, blue{};
    if (!(input >> red >> green >> blue) ||
        red < 0 || red > 255 || green < 0 || green > 255 || blue < 0 || blue > 255) {
        return std::nullopt;
    }
    return Color{static_cast<unsigned char>(red), static_cast<unsigned char>(green),
                 static_cast<unsigned char>(blue), 255};
}
