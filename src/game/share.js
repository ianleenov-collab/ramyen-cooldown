// the link button: hands the bowl number and the score to the phone's share sheet or the clipboard.
var resultShare = null;            // the result being shared; null when another bowl has begun
function resetShare() {
  $('r-share').textContent = '링크 공유';
  $('r-share-link').textContent = '';
  if (resultShare) clearTimeout(resultShare.shareTimer);
  resultShare = null;
}

async function shareResult() {
  var card = resultShare;
  if (!card || card.sharing) return;
  var url = location.origin + location.pathname + '#b' + card.seed;
  var text = '라면 식히기 ' + card.score + '점 / ' + TOP_SCORE + '점';
  card.sharing = true;
  try {
    if (navigator.share) {
      try {
        await navigator.share({ title: '라면 식히기', text: text, url: url });
        return;
      } catch (e) {
        if (e.name === 'AbortError' || resultShare !== card) return;
      }
    }
    try {
      await navigator.clipboard.writeText(text + ' ' + url);
    } catch (e) {
      if (resultShare !== card) return;
      clearTimeout(card.shareTimer);
      $('r-share').textContent = '복사 실패';
      $('r-share-link').textContent = url;
      return;
    }
    if (resultShare !== card) return;
    $('r-share-link').textContent = '';
    $('r-share').textContent = '복사됨';
    clearTimeout(card.shareTimer);
    card.shareTimer = setTimeout(function () {
      $('r-share').textContent = '링크 공유';
    }, 1500);
  } finally {
    card.sharing = false;
  }
}
