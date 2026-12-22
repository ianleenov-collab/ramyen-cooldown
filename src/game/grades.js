// everything that differs between the three ends of a bowl.
// cuts: scenes of ending.js in order. picture: places in the small drawing on the result screen.
// sound: played with the result screen. A failed bowl has had its sound in the scene.
const GRADES = {
  fail: { name: '실패', cuts: ['hide'], pose: failPose, picture: L.resultPicture.fail },
  pass: { name: '성공', cuts: ['cool', 'raise', 'drink', 'lower', 'relief'], pose: smilePose, picture: L.resultPicture.pass, sound: 'card' },
  best: { name: '대성공', cuts: ['cool', 'raise', 'drink', 'toss', 'hat'], pose: smilePose, picture: L.resultPicture.best, sound: 'best' }
};
