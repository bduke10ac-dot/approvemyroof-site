/* Maddie help bubble + thank-you presence (Dec 25, 2026).
   Existing Maddie cartoon, reused exactly (same avatar asset as
   maddie-widget.js / app icon) — never redrawn. Friendly guide,
   not a pop-up ad: fixed position (no layout shift), dismissible
   for the session, hidden after a capture. No pricing/legal copy.
   Loaded with defer; ~14KB total incl. avatar, cached site-wide. */
(function () {
  "use strict";
  if (window.__amrMaddieHelp) return;
  window.__amrMaddieHelp = true;
  var AVATAR = "data:image/webp;base64,UklGRvoWAABXRUJQVlA4IO4WAACwegCdASpAAUABPnk8mkkko6KopdPJ2RAPCWVu4XCA9R6dZGPlHra59xxRKFoav6s3v3mk8070+b2d6MHTH2mq3M1+nX3oNtTubm0IBu6d/F8+9OdkA9Yv/g8yGoh0wiNeK2EZqYCJCLT5WQSEWnyrjM/qD+IsN7G1zf8oHej5WQSEWnyb4Pjsd43jF24bKCfCREaAroIBumuLcIg1GubOpVI+B/mjo+mRoMI9p8rIJBIGdLl0bt8OwvjwqgfboT+GDFUNwMnwo4xWJeK4Fonsi0HAZ+xtcmFqa4eqa/jyjmks877T1osEpPMb3nDFJ/hol/LS5hjGVjSszuTeFXOzw5XN0WH8UMFxwIZLXhZChLz1GeYiQi09nfBmax3EHmowf+eEEvgCnkNp51z91tWdtTS6dv/n686O4rzr1QwDV77T5WTPjVUquizP1lZ37LmInIhktcDqGNwBjDd7roWfdhpCqGwQCau17+dpWQDqHwi0+SD8bEA21eS4q+NWbicu/MAXTLhNh6Y6Nb0P4jPInsEmHHUvX73iXtaFmuIWSO2ItnlX5NsSoJ6Ny7GF5XT4Xfr8fKyFYSERLLLBYOG4hIcaJehKPqNXCAsmfc+3EFdjgZjeVkmJwWG0houOpWQSEWlyutmSb0NdEtT+I0Tmm379qEFzgUFEHAuKOnZos7/XMfCvhBGfHA9rIJCLT2ULKLQIaEB0vbdcTWV4JSCDcyjRlsi2qRJT5bHTcmqEpPALGFtPh5XvtPk3kThW8QNLk++3T6puLJPm4ScrxUJTc+D4ZJlieuQIA+E/EboLXavRzz47NOEt0g0ywESIhFFz1BXY2ZZ82YptN16tF5TYqqgt7ADdwNCcqt33Q64j9IPu61MvKdJ/UV/ThPWC6YFXb/GF9eLcNOc/afLGi5lOJ4oWDKQd4ZHO2weO6SU1DCYz2CNaxba/dtUzfoUTGGfC1iZpFXEWZkGQySzPO+MiV00L0Z7jGhQOVKZJqV1oHS7fBNYPhFLOQCev/hTMFcF4PPE07bK3gkQXPNgsa2sDzWG/MavfbGskD89ipf8EFbXJBNFANScL9pHoZendrUuYwpKqPQwUyHcZr/Q0+3HkKwvpNGvAnYA5Up2Ply88aXV+0+TfaaKJLJBXSizcupAQ2e8ETQx1lWfus5qm9hb1wa7ITUENP39xdpx7Sem8Ayg7S5C0alJYBqCyM6Qc38wlExb8khaGUOmYWFe/EygpOZ1LZBAWtL2fgMlbLGsVomQpdA1n6W/ieJy8nrpJ5/uzV0cAhbAnlUNCWksR4Mw9jK8FDeYOWb8cmRgKpAAA/v8RVRQt8AACZNb4VOK/0RfWknbHaJqpL1rCE2z+StqYkgA37LENilmLnXsoRf1ubcBn70BbJ7f0ZZhP0NcDjEyf5ug2w7AdK+Z9qQS8s5npiOj266SUzGqkbU21ucgxF7aLVuJ3dqjhq5Vv9ENTqfn1eUri9b5itcQoza63IAj9uWSeLapNUroa5uxkuj+Bf/qUjzBvWBINYf3v2VGa9LBK81EFzKbdf2P780Jydp9tXP7Ly+OvLi8D6vI1CcRv6Qe2HQOrJHonkRemYiTAorQ/crrUVFqCUOlI+p9GE45d3wvxHYgMTnHLf8Tpgg1AdL4rgXxqvUCXRydE5fXnkhf7Th/KLpP4f3lM0Re7FsazgEAfyI1xO2Ja8wbBJsMvn0Niqxd79wGumXuQuX4T4/bvu53oxDgqHkuBAdPDxrmk+sgqySi+AI1DH+DoRjDHmIJqMfO5KWvJ4bWXku+9EvLSW2YGsssqQ/PyrIow4zPEHrnR8//zvHGErK9no8bEmmgdi9bEBfYF/vdM8yy7YFN4qp3LKiy3iT5Sx7GPLPu/z7UsfdjrveHNLL8TChcVmpGxiC8FMNNEdfsxmnP4JtH7n70xdXe7PT5nEyJ93JRcW3s+8tD04qluuJKhTgS1VGqV7PFtLZfO9txdFp0+K526ZzqzS9767XO7ir1i2aew7uXhP+Ltq0cgN//Lh50l1oBbzT81TTr9v3fE7m/khVZx+m2pActyd6VAfg8GlYo9qiwVy8NCTvCFp0WSPqUUFvv9w+FJfsmU/ngm9cwdIjJkEYZzkTJFLl7JFcUzV8CVIsqqhuQW4tlLdwWG8infzxm+LhIRIym1dFxttwS/23/QYQt3nAEpzyaDysXD+XpmmQiUxplEUwKxjaW5G/Qd2grpjbM46m+gMRiL4w70rDQ8lf529KCyyeju0U9aTgpC2joeOZcnwAjCzSOQDsHNEYHfxx3rpCv6qP1AJ4iv+/QruAYxV3aWfae45KV2QJVCku5SA+hCf5OE0/NTz7FGx3wc0eDkTqbrFydcV/QuwTokwqFnSNDCxAzm7ajOGkdD8TwNugVHMC0mj3p7SVrCqEvuFdcKt8fgRQWP5XWekSNxNNarAeEkaSTJI6AEFTuSTdj+3BJF06ZWu5DaSZ5rJ4luhUTrh+4VnZZVHqsz6UXW41oPkxCTncxo1TYkdBcZA8fd3b67YPaHf1q0pMeqDYufX85qcjoIg/eBjS4uR2YVK9oDXUKnsByRR92YlCdVFP8ySuy/App6FB6DiO8xGtSPghy7FF5KxFl92YaJ+4xyGmsKpNPsfRzSRTCTqfxgESeHf4MgUyzvcvuXO4R8KViO+oct/1kpvNtIt0lqUEV6XLucANG3656ZtalxY6qOrXxc+fpv9et6IY8V6Z73NJJGdkdJZe7qRNcDkEmEoADgnsugoOsXxhwIbyXEiSPhU4oED6Mq6kBjrKq7P0xylik6E/GMiLE3/sMoKHSyChzfmEgjl/p7vpg9Mt2oDhh/X8EvKAoP6iGglX61p7WOXHMAPk8DpZQQRJb/WCh0q/dpI+eQA59pmCbqXv6JlgnFfDOo8TYEwnw+W5IfXo9lKt5KELAAwKzMF6AD6gLFSYiekqejA66nr30+g+OfSXYZpRumch/hkPwK6Lrv4A3bBszaCBkNMCE3sYsrcGesMAP09eLmTRqIJjvJgz9H1D7SmnajlEOvwtY5lbvy48pCDB0Ex4OCwZs68h2V5UtYJ1jS/lsz+cPKSEq2E8ROtykxxUY0p8wfXBP4kDJOwv33s5kLuIqmPYv9pWBHVt9qKdDGqhL23aszfH5WN9vA9JYhcT97fMvTKfkTlZJmcmVZIuRHo+rMFA0s3U7RILaXXsj15HG1oYd559kySVMEVqDrhjo+XwyPstz15nlKepJh57dzKkST3MtWtNttDo08e/RnRxJSsygAAMVxJhuZkwULWivebvTAeyJ86e1o/vxLRsmmlH3yGCQ9mygk6wBcHwSx3BU7g743/Ufy+DYgb77+A5l8BnpR6/wMuRdREq/ALs6CQp+piDxQdFfAlaVtkyOLrYvPB5UAX/75+ym3Mxuk0gFSc03nRNz/Lb6vgOewLJdHQUHf4f9MPOS54U4HojnQ2s6/Z7AEqWHdZyPBbqwAABD37oL1sSLeil1oCcdy/2HiwYZjUhrc/Sp8d0uyarvhRtFa2IKlj0zQEfq3ykbigd6jSkbVT/mz+DIgwQxaHHh739BSrCOZkGOrGsjUr0/64WLsKG4Q+1zaUHCmpbIX5u7Ge3r4MvWCTFrQLV3gsQCjaUQXfiy8l9R5gkhLkRt5C+s2tDSkzu+CQ+BuYZ1xV63bjI/VbL77CM2ErJ3pdOmBr8glvRVp0Os6fGl8unmHahWSIZwaukw3upOcEOZd7PMI9rJmY+iB2vxxih9tSwRFHo0Hb+hwIRtHtJdhAAKyi3G1jIQAqkeWg4CLOdndIiI5eF0KKRQAdYDSX5SbFx1Dfkly/s23vAou3DzewDiBzydjf/btNe3WdjhvBFTknMYUBNXP4zopiJKXfit94GEeoFqa4DyoMnL7MBwpBvZjRKfVCgDpVGoQ12rtDT2iaxWafphDimlF/pf26cTzqZf8uxFlwM/CPYMTMo0G/kE2I4UFrO39h90djs8CRogvu4qTzAQgv8kODofrhRnfWUz21HEIQiXTXq69xgi9t8SVey7ST9c7QB55hf1YxrPK2SBaoYczZA9YSNuT9zRP26P8nvclFp6vEhP1QekwIXBwIHuX4hGpFKAHpbsWVvwiYtkr6qglcNFNdXYUYIBc6Lj9ARSvwBZ/GkEHICD/YsXzwy7D9QQb0O5bvXHOedLUvy9Ln/mLA+otaa89QnYSxZ6q9i+7Bm57PrIlWrVVBZEYBMIn5QuZtCkgTwE3WkgMF37+K+uyEUCJ7zgSuC0mqaZkwrMfL64K3EYbxW4JL+eBFs8qYGqidiLaU6Swa++gXVua7YSUEYBi3tqbnajw19s3xsjQhdVPBEb4broRz45hcpN7r17YnLN8LeSF2ClAuYFc2rR/ur3kraGr1kiqitxhmAT6/HwmeSvjsCjXUBMrPs5boO7BFwq40i7oTCNc7DzoaGY5zkVonzrNva/OjNfCqyV7U9s7Z/VakhWO94aHY79twEDfugtwCl+OUNl3BB86cdcCpyu6CF5IZbXiEmKfi3Pwb9M8NW9Od29hHtVrVIbvp4Gfo2u3HZpe8ZnlFFUd46BRceOZ7uF7OED5kt4SuN4TN+9PnDsT4cNtYvFKe2YULcyV4NNh7Uthk55AWbc4O05R+zh1momcToAMUDC7fvwV4BpAO5a8BfNmufSBAAOi0thTg9WxI+NspxcHEytSXGNNtbvDTTE9lS9fdQ/dgU1+QFpjU8O4DYZPIO4hc9sxRZnsJzpeFKr6ps3SDIbhqZAcABrmfYw497l0qR1853OZtiEOO05KAKMdS7yzPBp4s49hW0I8uSG9kAFLXiV/HHxzQAclWz7G6/tSt3MnNo1AY0Jw6FHdMx6GC37bhSQV4qgR0LoM0pFf2BExBMt/i2nTppYuNAjDMtXmL7j72Z0BGSXr/mG2kEOcme2pHQFuYkClYazX2crJmKU49LS1dUdASwDRAw1SVS88qgq+PrmOyCmwF60mroPKMu2KRfaGJ6efSC65q+hmX2gc10DqMv83Vk9/Ywe1lNwH0/nAuBRD9GUVcK1NF8AQhIpeqao+lTZBtcdHfB6r1l6BS4IA6RDbvfBhpKZ4xf/x50kFhtK8V9zIUtjPs1YRbU6pnEzl3nGqej08lwj9p9IMOw0S+nzCYnLq43NTAR3Ow7DIMOGqIvKcEJOzrF83BJa1NKTMCvfsweSt/r96yu1O3/Zry1fY8N+vVqu/02buJj9KtPYQIPwfAUagCt6aP0qXe6S+taR3XmGFr/wxA1uhdErxOFpP5QU0dztiqjwxwNpcj2Di8pGYywGO8/6LIX11cM12wX2l9GfJyxAGeG7AjqvN/MpXGL1dpJXaAqwDoms+EGEerl/hwGZLJbioNu4Fm3N+EJaEzDlViFwnmvWirMv+Q7kEiJtcnXBjG0Hvg9fWobGpVA6taHzBcCePoC1NKZg1bLsbP6A+Ao34Ga7S/M2BMSQtH4SkQ7ZestwdD+dgJ1JBWZGlJchEcEjCKns+2G2SAvmjdyv2W9Xe3PbyWkDQX/WWaMKs2aLRJVsWxs4Lu0rnefBiMIwh3gikxJ6S9GowxpcRYEj/vg1782rHkItpAIZ0xenC9G/IZy7BLGGIrjtenhq2qv3OEWcv7tPX56DrqLsnhwMOZO7IMkODvhXIQwaJA6u9Jyx7rA2XSJEZ4Ynh7SXDHZIA/Y6eYpu+957DsREAWHVaT6GXB6e/7OYaSJhIJfKzGiHBsYgbULQtzxBFxi2+hKQHML6AoFNwy4FXk/I3ZrkL/iVMOIVP9AVZe0JA1SrHVMmLIfqiSwCzG1eCvoxQYQgzty/Wdyh6BOeAOxmE9T0WcZ/i0/sVqlvv3yk8ZCqLhVEeILLFkBKDY4Xj/uM5M4N0x426baa98oPRIvTjTggQ4gkmR2FM9oGgJUlEyU8K4KhipPQK/H3Ijtynu+UAlif2iNjS//lxiX9vQrmhBXswryIk4ir/yCCTPIiIX55OB0CZywls1HmKYDSHvMRw5jAgGwTFNwLGHa2N2SuTrAvFtKR/Qk/6/AyaExxuzdpZNzULysW3KqACv4d+xJRhBO7Ud/3iRQ0epG2nDtYObrq50Jtbw7NiLFbxT9z4Cnu+Nk2Kcm6T0LHPXIPmECd4zFgNo+ETK4qahl2texFIY/qCQ/xtkPnj1O3lQL8uTpY3n08sSDz/wpRjN4a1XmENYNDi9qd0MtckHFI5VY1Ve66Kb7rtvHkrxp+0ZRjqeppAAkb4qaottKPDxwR+Kk/0gAKUK6KrpMUdUP4PxsMTPUKLek1Yydcp64naRHU0OWAoEjfhXKbSNlJBi4twiT6nmi5gWXDE0gMrpWPIJMDiwxiHXzplyH8zxQJwGq24bajE+227sjVmPpVJHu9Hn4ein9jtNN+XBZu8mXIiNkw976KvHBgYvpzypw+84Tx9Rr5nh8l5T+c8jVwbnxrUF5JrVAem3kMKBYljMB/uEntxtS4StW+ALKe/cnpb3fzx8fpf7dBbNlNHUT7P7eS8/4S9+7txhSQma/Zk7Gf0P82UnvtbUowAaHV9DtWg4KOk0wNh09wzk3zXNLQDa6NVv7idVeblt/DDzXg8K9WFTKhl3NfoRWyOhSY7OAAfJekDd2ismmy5yKLC6u1c8sBYOSD1TZXN+cIlXhnADIoFg8CI6Cbw2d2N4cpMQAmB6k9FkDGX4XN1Q/Xdqt6y4WtxdlxQpshkDMxhDW9BFBG62sflARAWCJWbK+5XiCP1tmMzignksgIq5ArC3igP1dHLO4y2k01l7cro5cKahDgLK6zVdTnFspZ4DK/poQOHIKVUOWOczh3klaIt1OgETQaEQ5J4Z3Y/4LU+cBbqf6TwSPXfxJzU9EG33RfN9f5z5mYoba/5v1DgQsETkGs1ZHAc5Lld3EeylRHbNS/RfEQg6tuC0noOkUgwYJujXiM/gfhPhSp6Bd/SXTxmt267LZzo8dGV2fxAREKCgmSP80Pap9s6s5Fw+CUoh2L/E+GtD5LnLFXEFsypFEP0+RQrTQeBuGMORb0+NgnDFnjt5CMIi+pmPnpW3wf9USpcH0STLN/cFleJ8B/8CZnuReC10rz+Hzi2I8qkSl+dRIiB7QtxMZvzaH+es/XgtJDQbq/QlWvTGaMh6h/Q6ROxk/yI7W52FXPU2wyVBQD+GHs1qmjxETMIGx86Sq/fMowbKRxR75m1FbSkcXtYwsiumD4Q6+mllvrmFRjFLxm+jUnz11yN/dND8PIAcrSDK657nBCzHTlt3rqJ6fOlV2bqxLGb3hTXw7UMfkHywhHmGlis3LU7rgL62rG+qQrsbRCf1vE8Laqa1CGih8CGH6Xs5Y8W5Mu01jbhvPhIFOgRRZls7OljtH/S8aRgAcGJ13hZ4bqyyClD0ibrLFa0s4Q9jPnrIDw8AxlkEQU+Vw9KPywW8tK9E35po6FRPATlHmwkGACEEAnaEyPg+r9qkThB14xFhhlBPghWUf0d7ZuE7jX4vDCj1eJUbfSY3sHtvLBFjyavSHUbSAuSyeAVJAXT5FYRUFBlplT3R5pq6VfjpS3QZ+fdMlesyHrhx4n6CUB/6/y8bZbVFLh2mY4hdOLvQsu7yG7UN3v+TYR/po/2D1waolvNOlWmQbWyJIKj8l8UqFiurtrMYuRwHWf3nJM3Y2zRiheh1GzET+O18jQJ+lrkAd4/qMqbZtx/dqiF0p1ww0x2LkIxh5X25WeADGG6P56py8FGCk77LwY89Yx+T4rnnvD9T1c6g9bIURkg2iFH2IymH7WSLihSAKaZSaAFxlCFOV5IQlGqS61bIafOBuOEMATEAAgVzDHWZcgAAA==";
  var path = location.pathname;

  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function track(ev, label) { try { if (window.gtag) window.gtag("event", ev, { label: label || path }); } catch (e) {} }

  var css = document.createElement("style");
  css.textContent =
    ".amrh-pill{width:auto;max-width:calc(100vw - 28px);position:fixed;right:14px;bottom:max(14px,env(safe-area-inset-bottom));z-index:9997;display:flex;align-items:center;gap:9px;background:#0f2a4a;border:2px solid #c9a227;border-radius:999px;padding:5px 16px 5px 5px;box-shadow:0 10px 28px rgba(15,42,74,.35);cursor:pointer;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;opacity:0;transform:translateY(10px);pointer-events:none;transition:opacity .35s ease,transform .35s ease}" +
    ".amrh-pill.on{opacity:1;transform:none;pointer-events:auto}" +
    ".amrh-pill img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 16%;background:#fff;display:block}" +
    ".amrh-pill b{display:block;color:#fff;font-size:14px;line-height:1.15;text-align:left}" +
    ".amrh-pill span{display:block;color:#dbe4f0;font-size:12px;text-align:left}" +
    ".amrh-x{width:30px;position:fixed;right:10px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 48px);z-index:9997;height:30px;border-radius:50%;border:0;background:rgba(15,42,74,.75);color:#fff;font-size:16px;line-height:1;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .35s ease}" +
    ".amrh-x.on{opacity:1;pointer-events:auto}" +
    ".amrh-card{position:fixed;right:14px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 68px);z-index:9998;width:min(322px,calc(100vw - 28px));background:#fff;border-radius:18px;box-shadow:0 18px 44px rgba(15,42,74,.35);padding:16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937;box-sizing:border-box}" +
    ".amrh-row{display:flex;align-items:center;gap:11px}" +
    ".amrh-row img{width:52px;height:52px;border-radius:50%;object-fit:cover;object-position:50% 16%;border:2px solid #c9a227;background:#fff;flex:none}" +
    ".amrh-says{color:#8a6d14;font-weight:800;font-size:11px;letter-spacing:1.6px;text-transform:uppercase}" +
    ".amrh-copy{font-size:15px;line-height:1.5;margin:10px 0 14px}" +
    ".amrh-btn{display:block;text-align:center;text-decoration:none;font-weight:800;font-size:16px;padding:14px 16px;border-radius:12px;background:#c9a227;color:#0f2a4a}" +
    ".amrh-btn2{display:block;text-align:center;text-decoration:none;font-weight:700;font-size:15px;padding:12px 16px;border-radius:12px;border:2px solid #0f2a4a;color:#0f2a4a;margin-top:9px}" +
    ".amrh-close{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;background:transparent;font-size:20px;color:#6b7280;cursor:pointer}" +
    ".amrh-thanks{display:flex;align-items:center;gap:11px;text-align:left;background:rgba(201,162,39,.14);border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:11px 13px;margin:0 0 12px}" +
    ".amrh-thanks img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 16%;border:2px solid #c9a227;background:#fff;flex:none}" +
    ".amrh-thanks p{margin:0;font-size:14.5px;line-height:1.45;color:#0f2a4a}" +
    "@media (prefers-reduced-motion:reduce){.amrh-pill,.amrh-x{transition:none}}";
  document.head.appendChild(css);

  /* Fill any static step-guide avatar slots (reserved size = no shift) */
  document.querySelectorAll("img[data-maddie-avatar]").forEach(function (img) {
    img.src = AVATAR;
  });

  /* ---- Thank-you presence on capture success ---- */
  function maddieThanks(el) {
    if (!el || el.querySelector(".amrh-thanks")) return;
    var row = document.createElement("div");
    row.className = "amrh-thanks";
    row.innerHTML = '<img alt="Maddie, your ApproveMyRoof guide" width="46" height="46">' +
      "<p><strong>Maddie says:</strong> You're in. Download it now, then start with the " +
      "15-minute photo walk — ground level, no ladder, one step at a time.</p>";
    row.querySelector("img").src = AVATAR;
    el.insertBefore(row, el.firstChild);
    store("amr-maddie-captured", "1");
    hideBubble();
    track("maddie_thankyou_shown");
  }
  ["captureMsg", "fc-msg"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el || !("MutationObserver" in window)) return;
    var done = false;
    new MutationObserver(function () {
      if (done) return;
      var t = el.textContent || "";
      if (/you're in|got it|on the list|download your|sent/i.test(t) && !/couldn't|did not|valid email/i.test(t)) {
        done = true;
        maddieThanks(el);
      }
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* ---- Help bubble ---- */
  var pill = null, xBtn = null, card = null;
  function hideBubble() {
    [pill, xBtn, card].forEach(function (n) { if (n) n.remove(); });
    pill = xBtn = card = null;
  }
  if (store("amr-maddie-dismissed") || store("amr-maddie-captured")) return;
  /* Kit/measure/etc. already carry the Maddie chat bubble — never two Maddies */
  if (document.querySelector(".amr-maddie-btn") ||
      document.querySelector('script[src*="maddie-widget"]')) return;

  var onMini = /\/mini-pack\/?$/.test(path);
  var onCheck = /\/free-checklist\/?$/.test(path);
  var utm = "?utm_source=maddie-bubble&utm_medium=help&utm_campaign=first-48-hours";
  var copy, primary, secondary;
  if (onMini) {
    copy = "You're in the right place. One job: your email, and your free mini-pack download appears right here on this page.";
    primary = ["Email Me the Free Mini-Pack", "#captureEmail"];
    secondary = ["See the Free 6-Step Checklist", "/free-checklist/" + utm];
  } else if (onCheck) {
    copy = "Start with step 1 — photos from the ground. Want it all in one PDF? The free mini-pack walks you through the first 48 hours.";
    primary = ["Get the Free Mini-Pack", "/mini-pack/" + utm];
    secondary = ["Email Me This Checklist", "#fc-email"];
  } else {
    copy = "Storm damage is stressful. Knowing your next step shouldn't be. Grab the free mini-pack — what to photograph, write down, and get in writing.";
    primary = ["Get the Free Mini-Pack", "/mini-pack/" + utm];
    secondary = ["Free 6-Step Checklist", "/free-checklist/" + utm];
  }

  pill = document.createElement("button");
  pill.type = "button";
  pill.className = "amrh-pill";
  pill.setAttribute("aria-label", "Maddie can help — open free mini-pack and checklist options");
  pill.innerHTML = '<img alt="" width="46" height="46"><span><b>Maddie</b><span>Need a hand?</span></span>';
  pill.querySelector("img").src = AVATAR;

  xBtn = document.createElement("button");
  xBtn.type = "button";
  xBtn.className = "amrh-x";
  xBtn.textContent = "×";
  xBtn.setAttribute("aria-label", "Dismiss Maddie help for this visit");
  xBtn.onclick = function () {
    store("amr-maddie-dismissed", "1");
    track("maddie_bubble_dismiss");
    hideBubble();
  };

  pill.onclick = function () {
    if (card) { card.remove(); card = null; return; }
    card = document.createElement("div");
    card.className = "amrh-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Maddie says");
    card.innerHTML =
      '<button type="button" class="amrh-close" aria-label="Close Maddie help">×</button>' +
      '<div class="amrh-row"><img alt="Maddie, your ApproveMyRoof guide" width="52" height="52">' +
      '<div><div class="amrh-says">Maddie says</div><strong>One step at a time.</strong></div></div>' +
      '<p class="amrh-copy"></p>' +
      '<a class="amrh-btn"></a><a class="amrh-btn2"></a>';
    card.querySelector("img").src = AVATAR;
    card.querySelector(".amrh-copy").textContent = copy;
    var a1 = card.querySelector(".amrh-btn"), a2 = card.querySelector(".amrh-btn2");
    a1.textContent = primary[0]; a1.href = primary[1];
    a2.textContent = secondary[0]; a2.href = secondary[1];
    [a1, a2].forEach(function (a) {
      a.addEventListener("click", function () {
        track("maddie_bubble_click", a.textContent);
        if (a.getAttribute("href").charAt(0) === "#") {
          var t = document.querySelector(a.getAttribute("href"));
          if (t) { setTimeout(function () { t.focus({ preventScroll: false }); }, 60); }
          card.remove(); card = null;
        }
      });
    });
    card.querySelector(".amrh-close").onclick = function () { card.remove(); card = null; };
    if (pill.dataset.lift) {
      card.style.bottom = "calc(max(14px,env(safe-area-inset-bottom)) + " +
        (parseInt(pill.dataset.lift, 10) + 68) + "px)";
    }
    document.body.appendChild(card);
    track("maddie_bubble_open");
  };

  document.body.appendChild(pill);
  document.body.appendChild(xBtn);
  /* Sit above any sticky bottom CTA bar (e.g. homepage) instead of under it */
  function applyLift() {
  var lift = 0;
  document.querySelectorAll("body > *, body > * > *").forEach(function (el) {
    if (el === pill || el === xBtn || lift) return;
    var cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.position === "fixed" && r.bottom >= innerHeight - 2 && r.height >= 40 &&
        r.height <= 180 && r.width > innerWidth * 0.6) lift = Math.round(r.height) + 10;
  });
  if (lift) {
    pill.style.bottom = "calc(max(14px,env(safe-area-inset-bottom)) + " + lift + "px)";
    xBtn.style.bottom = "calc(max(14px,env(safe-area-inset-bottom)) + " + (lift + 48) + "px)";
    pill.dataset.lift = lift;
  }
  }
  applyLift();
  /* Gentle entrance after load — fixed position, so zero layout shift */
  /* amr-visual-fix-2026-12-25: one Maddie per surface */
  function hasAskMaddie() {
    return !!document.querySelector('[aria-label^="Ask Maddie"],.amr-maddie-btn');
  }
  setTimeout(function () {
    if (hasAskMaddie()) { hideBubble(); return; }
    applyLift();
    if (pill) pill.classList.add("on");
    if (xBtn) xBtn.classList.add("on");
  }, 1000);
  setTimeout(function () { if (hasAskMaddie()) hideBubble(); }, 2800);
  setTimeout(applyLift, 2800);
})();
