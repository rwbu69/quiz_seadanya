const STATE_KEY = 'pastel_enigma_state';

const defaultState = {
  currentLayer: 1,
  livesLeft: 3,
  score: 0,
  history: [],
  askedQuestions: [],
};

// State Manager Object
export const GameState = {
  get() {
    try {
      const data = localStorage.getItem(STATE_KEY);
      if (!data) return { ...defaultState };
      const parsed = JSON.parse(data);
      if (typeof parsed !== 'object' || parsed === null) return { ...defaultState };
      return { ...defaultState, ...parsed };
    } catch (e) {
      console.error('Localstorage parsing error:', e);
      return { ...defaultState };
    }
  },
  
  save(stateObj) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(stateObj));
    } catch (e) {
      console.error('Localstorage save error:', e);
    }
  },
  
  reset() {
    this.save({ ...defaultState });
    return this.get();
  },
  
  update(updates) {
    const current = this.get();
    const newState = { ...current, ...updates };
    this.save(newState);
    return newState;
  },

  decreaseLife() {
    const current = this.get();
    const newLives = Math.max(0, current.livesLeft - 1);
    return this.update({ livesLeft: newLives });
  },

  advanceLayer(points, questionAsked) {
    const current = this.get();
    return this.update({
      currentLayer: current.currentLayer + 1,
      score: current.score + points,
      livesLeft: 3, // Lives reset each layer based on user preference
      askedQuestions: questionAsked ? [...(current.askedQuestions || []), questionAsked] : current.askedQuestions,
    });
  }
}
