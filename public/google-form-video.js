(() => {
  const copy = {
    zh: {
      upload: '上傳影片', reopen: '重新開啟上傳表單', check: '確認影片已送出',
      guide: '會開啟 Google 表單。登入 Google，選一支 100 MB 以內的影片，送出後回到這頁。',
      blank: '尚未上傳影片', waiting: '送出 Google 表單後，請回到這裡。',
      checking: '正在確認影片…', received: '✓ 已收到影片',
      pending: '還沒收到影片。請確認 Google 表單已送出，再按一次確認。',
      retry: '暫時無法確認影片。你填的資料還在，請稍後再試。',
      required: '請先上傳影片，並等畫面顯示「已收到影片」。',
      length: '請上傳 60–90 秒的演唱影片。',
      link: '改用影片連結',
      switchError: '暫時無法取消前一支影片，請再試一次。',
      restart: '請重新開啟上傳表單，再選擇影片。',
      invalid: '影片無法使用。請確認上傳的是一支 100 MB 以內的影片，或聯絡主辦。',
      rules: '每支 60–90 秒。填好歌曲資料後，按「上傳影片」。',
      cap: 'Google 表單每次收一支影片，大小上限 100 MB。',
      confirm: '我確認影片是本人連續演唱 60–90 秒，臉部及聲音清楚。 *',
    },
    en: {
      upload: 'Upload video', reopen: 'Reopen upload form', check: 'Check my upload',
      guide: 'Google Forms opens in a new tab. Sign in to Google, choose one video up to 100 MB, submit it, then return here.',
      blank: 'Video not uploaded yet', waiting: 'Return here after submitting the Google Form.',
      checking: 'Checking for your video…', received: '✓ Video received',
      pending: 'We have not received your video yet. Submit the Google Form and check again.',
      retry: 'We could not check your video. Your form is still here. Please try again.',
      required: 'Upload your video and wait for “Video received” before continuing.',
      length: 'Upload a performance video that is 60–90 seconds long.',
      link: 'Use a video link instead',
      switchError: 'We could not clear the previous video. Please try again.',
      restart: 'Reopen the upload form and select your video.',
      invalid: 'We could not use this file. Submit one video up to 100 MB or contact the organizer.',
      rules: 'Each video must be 60–90 seconds. Enter the song details, then select Upload video.',
      cap: 'Upload one video at a time using Google Forms. Each file can be up to 100 MB.',
      confirm: 'I confirm the video shows me singing continuously for 60–90 seconds, with my face and voice clear. *',
    },
    ne: {
      upload: 'भिडियो अपलोड गर्नुहोस्', reopen: 'अपलोड फाराम फेरि खोल्नुहोस्', check: 'भिडियो पुगेको जाँच गर्नुहोस्',
      guide: 'नयाँ ट्याबमा Google फाराम खुल्छ। Google खातामा लगइन गरी १०० एमबीसम्मको एउटा भिडियो छानेर पठाउनुहोस् र यहाँ फर्कनुहोस्।',
      blank: 'भिडियो अझै अपलोड भएको छैन', waiting: 'Google फाराम पठाएपछि यहाँ फर्कनुहोस्।',
      checking: 'भिडियो जाँच हुँदैछ…', received: '✓ भिडियो प्राप्त भयो',
      pending: 'भिडियो अझै प्राप्त भएको छैन। Google फाराम पठाएर फेरि जाँच गर्नुहोस्।',
      retry: 'अहिले भिडियो जाँच गर्न सकिएन। तपाईंले भरेको विवरण यहीँ छ। केही बेरमा फेरि प्रयास गर्नुहोस्।',
      required: 'अगाडि बढ्नुअघि भिडियो अपलोड गरी “भिडियो प्राप्त भयो” भन्ने सन्देश पर्खनुहोस्।',
      length: 'कृपया ६०–९० सेकेन्डको प्रस्तुति भिडियो अपलोड गर्नुहोस्।',
      link: 'भिडियोको लिंक प्रयोग गर्नुहोस्',
      switchError: 'अघिल्लो भिडियो हटाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।',
      restart: 'अपलोड फाराम फेरि खोलेर भिडियो छान्नुहोस्।',
      invalid: 'यो फाइल प्रयोग गर्न मिलेन। १०० एमबीसम्मको एउटा भिडियो पठाउनुहोस् वा आयोजकलाई सम्पर्क गर्नुहोस्।',
      rules: 'हरेक भिडियो ६०–९० सेकेन्डको हुनुपर्छ। गीतको विवरण भरेपछि “भिडियो अपलोड गर्नुहोस्” थिच्नुहोस्।',
      cap: 'Google फाराममा एकपटकमा एउटा भिडियो पठाउनुहोस्। एउटा फाइल बढीमा १०० एमबी हुनुपर्छ।',
      confirm: 'भिडियोमा मेरो अनुहार र आवाज प्रस्ट छ र मैले लगातार ६०–९० सेकेन्ड गाएको छु भनी पुष्टि गर्छु। *',
    },
  };
  const text = key => (copy[document.documentElement.lang.split('-')[0]] || copy.en)[key];

  function install(form, api) {
    const stage = form.querySelector('#entry-stage-1');
    const originals = [...stage.querySelectorAll('input[name="demo_url"], input[name^="demo_"][name$="_url"]')];
    const round = form.elements.namedItem('round_code');
    const controls = [];
    let account = null;
    let active = false;

    function update(control) {
      control.panel.hidden = !active;
      const formMode = active && control.formMode;
      control.label.hidden = formMode;
      control.label.toggleAttribute('data-form-video-source', formMode);
      control.input.disabled = formMode;
      control.link.hidden = !formMode;
      control.link.disabled = control.busy;
      control.link.textContent = text('link');
      control.help.hidden = !formMode;
      control.status.hidden = !formMode;
      control.upload.hidden = control.state === 'received' || !control.open.hidden;
      if (control.state === 'received') control.open.hidden = true;
      control.upload.textContent = text(['waiting', 'pending', 'retry'].includes(control.state) && control.started ? 'reopen' : 'upload');
      control.check.hidden = !control.started || control.state === 'received';
      control.check.textContent = text('check');
      control.help.textContent = text('guide');
      control.status.textContent = text(control.state);
      control.status.dataset.videoState = control.state;
    }

    function render() {
      form.toggleAttribute('data-google-form-video', active);
      controls.forEach(update);
      if (!active) return;
      for (const key of ['videoTechFile', 'videoPlatformSimpleNote']) {
        const element = stage.querySelector('[data-l="' + key + '"]');
        if (element) element.hidden = true;
      }
      for (const [key, message] of [['demoMultiRules', 'rules'], ['demoFeeBoundary', 'cap'], ['videoConfirm', 'confirm']]) {
        const element = stage.querySelector('[data-form-video-copy="' + key + '"], [data-l="' + key + '"]');
        if (!element) continue;
        element.removeAttribute('data-l');
        element.dataset.formVideoCopy = key;
        element.textContent = text(message);
      }
    }

    function reset() {
      for (const control of controls) {
        control.started = false;
        control.formMode = false;
        control.open.hidden = true;
        control.state = 'blank';
      }
      render();
    }

    async function request(control, action) {
      if (!active || control.busy || control.state === 'received') return;
      const selectedRound = round.value;
      const replace = action === 'start' && ['invalid', 'length'].includes(control.state);
      const member = account;
      // Open directly from the tap. The Google tab cannot control the registration page.
      const tab = action === 'start' ? window.open('about:blank', '_blank') : null;
      if (tab) tab.opener = null;
      control.busy = control.upload.disabled = control.check.disabled = true;
      control.state = 'checking';
      update(control);
      try {
        if (replace) await api('google-form-video', {action:'discard', round_code:selectedRound, position:control.position});
        const result = await api('google-form-video', {action, round_code: selectedRound, position: control.position});
        if (selectedRound !== round.value || member !== account || !active) return;
        if (result.received) {
          control.state = 'received';
        } else if (action === 'start' && result.upload_url) {
          const url = new URL(result.upload_url);
          if (url.origin !== 'https://docs.google.com' || !/^\/forms\/d\/e\/[\w-]+\/viewform$/.test(url.pathname)) throw Error();
          control.started = true;
          control.state = 'waiting';
          if (tab) tab.location.replace(url.href);
          else {
            control.open.href = url.href;
            control.open.textContent = text('upload');
            control.open.hidden = false;
          }
          return;
        } else control.state = 'pending';
      } catch (error) {
        if (selectedRound !== round.value || member !== account || !active) return;
        control.state = error.message === 'form_video_start_required' ? 'restart'
          : error.message === 'form_video_invalid_file' ? 'invalid'
          : error.message === 'form_video_invalid_duration' ? 'length' : 'retry';
        if (control.state === 'restart') {
          control.started = false;
          control.open.hidden = true;
        }
      } finally {
        if (tab && control.state !== 'waiting') tab.close();
        control.busy = control.upload.disabled = control.check.disabled = false;
        update(control);
      }
    }

    for (const [index, input] of originals.entries()) {
      const position = index + 1;
      const label = input.closest('label');
      const panel = document.createElement('div');
      panel.className = 'field full form-video-upload';
      panel.hidden = true;
      const upload = document.createElement('button');
      const check = document.createElement('button');
      const link = document.createElement('button');
      const open = document.createElement('a');
      const help = document.createElement('p');
      const result = document.createElement('p');
      upload.type = check.type = link.type = 'button';
      link.className = 'btn btn-soft';
      upload.className = 'btn btn-primary';
      check.className = 'btn btn-soft';
      open.className = 'btn btn-primary';
      open.target = '_blank';
      open.rel = 'noopener noreferrer';
      open.referrerPolicy = 'no-referrer';
      open.hidden = true;
      help.className = 'field-hint';
      result.setAttribute('role', 'status');
      panel.append(upload, open, help, result, check, link);
      label.after(panel);
      const control = {position, input, label, panel, upload, check, open, help, link, status: result,
        formMode: false, started: false, busy: false, state: 'blank'};
      controls.push(control);
      upload.addEventListener('click', () => {
        control.formMode = true;
        request(control, 'start');
      });
      link.addEventListener('click', async () => {
        if (await discard(control)) control.input.focus();
      });
      check.addEventListener('click', () => request(control, 'check'));
    }

    async function discard(control) {
      if (!control.formMode) return true;
      if (control.busy) return false;
      control.busy = control.upload.disabled = control.check.disabled = true;
      update(control);
      try {
        await api('google-form-video', {action:'discard', round_code:round.value, position:control.position});
        control.formMode = control.started = false;
        control.open.hidden = true;
        control.state = 'blank';
        return true;
      } catch {
        control.state = 'switchError';
        return false;
      } finally {
        control.busy = control.upload.disabled = control.check.disabled = false;
        update(control);
      }
    }
    const visible = control => !control.panel.closest('fieldset')?.hidden;
    function firstMissing() {
      return active ? controls.find(control => visible(control) && control.formMode && control.state !== 'received') : null;
    }
    round.addEventListener('change', reset);
    form.addEventListener('reset', reset);
    window.addEventListener('ghv:languagechange', render);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      for (const control of controls) {
        if (visible(control) && control.started && ['waiting', 'pending'].includes(control.state)) request(control, 'check');
      }
    });
    return {
      configure(enabled, id) {
        if (account !== id) reset();
        account = id;
        active = enabled;
        render();
      },
      firstMissing,
      async discardFrom(position) {
        for (const control of controls) {
          if (control.position >= position && visible(control) && !await discard(control)) return false;
        }
        return true;
      },
      reportMissing() {
        const control = firstMissing();
        if (!control) return false;
        if (control.state === 'blank') {
          control.status.textContent = text('required');
        }
        control.panel.scrollIntoView({block: 'center'});
        (control.started ? control.check : control.upload).focus({preventScroll: true});
        return true;
      },
    };
  }

  window.GHVGoogleFormVideo = {install, error: () => text('required')};
})();
