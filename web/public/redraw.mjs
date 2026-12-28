// Segment indices identify undirected edges, independent of drawing order.
export const edges=[
  [0,1],[1,2],[3,4],[4,5],[6,7],[7,8],
  [0,3],[3,6],[1,4],[4,7],[2,5],[5,8],
  [0,4],[2,4],[4,6],[4,8]
];
export const redrawRules={rounds:6,lines:6,study:5000,blank:2000,draw:20000,feedback:2000};
export const matches=(target,drawn)=>drawn.filter(edge=>target.includes(edge)).length;
