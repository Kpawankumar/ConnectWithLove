export const guides = {
  "birthday-surprise": {
    category: "Birthday",
    title: "Birthday surprise websites",
    intro:
      "Turn a favourite photo into an online birthday gift. Choose a midnight reveal for someone who stays up late, or a cake they can light and cut on their phone.",
    heading: "Plan the reveal",
    tips: [
      "For a birthday website with photos, start with a childhood picture and finish with a memory from this year.",
      "Set the birthday in India time. To hide the entire page until then, also schedule the private link in the editor.",
      "Print the QR on a card or send the link when you call. Let them turn on the music.",
    ],
  },
  "anniversary-gifts": {
    category: "Anniversary",
    title: "Anniversary gifts for your story",
    intro:
      "Make an anniversary surprise website around the moments only the two of you remember. A timeline suits a long relationship, while a scrapbook gives each photograph room for a handwritten caption.",
    heading: "Tell it in three moments",
    tips: [
      "Begin with the day you met. Use the date you want the time-together counter to start from.",
      "Choose an ordinary ritual for the middle, like sharing chai after work. Write the small detail the photo misses.",
      "End with a plan for the next year. Preview the last message on a phone before ordering.",
    ],
  },
  "love-gifts": {
    category: "Love",
    title: "Personalized love letters and digital gifts",
    intro:
      "A personalized love letter can say the thing you keep saving for the right moment. For a digital gift for your girlfriend or boyfriend, pick an interaction that feels like the way you spend time together.",
    heading: "Find the right words",
    tips: [
      "Try a sealed letter for a quiet moment, or turn your favourite inside jokes into cards they can uncover one by one.",
      "Start with an editable English, Hindi or Hinglish note and replace the example with a detail only they know.",
      "For a private message, add a password and share it separately from the gift link.",
    ],
  },
  "friendship-gifts": {
    category: "Friendship",
    title: "Friendship gifts and best-friend quizzes",
    intro:
      "Bring back a group trip, a school-day joke or the first song you learned together. A quiz makes a shared memory into a game, and a photo puzzle lets your friend put it back together.",
    heading: "Build a quiz worth replaying",
    tips: [
      "Ask about a specific memory. Which snack did we buy at every stop?",
      "Add a believable wrong answer. Keep the joke kind, especially if others might see the screen.",
      "Use a photo everyone agrees to share and add a caption with the part of the story that happened off camera.",
    ],
  },
  "wedding-invitations": {
    category: "Wedding",
    title: "Interactive digital wedding invitations",
    intro:
      "Gather the wedding date, venue, directions and ceremony schedule in an interactive digital invitation. Guests can open it from a printed QR and reply from their phone.",
    heading: "Before you send invitations",
    tips: [
      "Enter both names and list ceremonies in order. Include dates as well as times for a multi-day celebration.",
      "Open the HTTPS map link yourself and confirm the venue entrance. Check that the invitation stays valid through the final ceremony.",
      "Enable RSVPs if you want replies in My account. Share the guest invitation link, keeping the private order link for yourself.",
    ],
  },
};
export const guidePaths = Object.keys(guides) as (keyof typeof guides)[];
