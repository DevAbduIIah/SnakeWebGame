# NEON SERPENT

A cyberpunk-themed Snake game with multiple game modes and customizable snake skins.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

## Features

### Game Modes

| Mode         | Description                                         |
| ------------ | --------------------------------------------------- |
| **Classic**  | Standard Snake gameplay                             |
| **Speed**    | Aggressive acceleration - snake gets faster quickly |
| **Walls**    | Obstacles spawn on the board that you must avoid    |
| **No Walls** | Wrap-around edges - exit one side, enter the other  |

### Snake Skins

| Skin        | Style                                    |
| ----------- | ---------------------------------------- |
| **Neon**    | Cyan glow with teal gradient             |
| **Plasma**  | Purple/magenta with pink glow            |
| **Matrix**  | Green digital style with binary overlays |
| **Fire**    | Orange to red gradient                   |
| **Rainbow** | Animated color-cycling segments          |

### Additional Features

- 3 difficulty levels (Easy, Normal, Hard)
- Progressive speed increase per level
- Particle effects on food collection
- Synthesized retro sound effects
- High score persistence (localStorage)
- Responsive design
- Mobile touch controls (swipe)

## How to Play

1. Open `index.html` in any modern browser
2. Select your game mode
3. Choose a snake skin
4. Pick difficulty
5. Click **START GAME**

No server or build process required.

## Controls

| Action | Input                         |
| ------ | ----------------------------- |
| Move   | `W` `A` `S` `D` or Arrow Keys |
| Pause  | `Space`, `P`, or `Escape`     |
| Mobile | Swipe in any direction        |

## Tech Stack

- **HTML5 Canvas** for rendering
- **Vanilla JavaScript** (no frameworks)
- **CSS3** with custom properties and animations
- **Web Audio API** for sound effects

## File Structure

```
SnakeGame/
├── index.html    # Game structure and UI
├── styles.css    # Neon cyberpunk styling
├── game.js       # Game engine and logic
└── README.md
```

## Browser Support

Works in all modern browsers:

- Chrome
- Firefox
- Edge
- Safari
