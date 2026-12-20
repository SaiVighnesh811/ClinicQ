// Creates temporary passwords with secure randomness and predictable character rules.
const crypto = require("crypto");

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const DIGITS = "23456789";
const CHARACTERS = `${LETTERS}${DIGITS}`;

function randomCharacter(characters) {
  return characters[crypto.randomInt(characters.length)];
}

function generateTempPassword() {
  const characters = [
    randomCharacter(LETTERS),
    randomCharacter(DIGITS),
  ];

  while (characters.length < 10) {
    characters.push(randomCharacter(CHARACTERS));
  }

  // Fisher-Yates uses crypto.randomInt so the required letter and digit are hidden.
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = crypto.randomInt(index + 1);
    [characters[index], characters[swapIndex]] = [
      characters[swapIndex],
      characters[index],
    ];
  }

  return characters.join("");
}

module.exports = { generateTempPassword };
