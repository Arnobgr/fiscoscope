import "@testing-library/jest-dom";

// jsdom has no canvas and logs an error each time one is used.
HTMLCanvasElement.prototype.getContext = () => null;
