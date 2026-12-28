import {scoreBand} from "../../utils/scoreBand";
import "../../styles/score-v48.css";
import { useEffect, useRef, useState } from "react";
import { getPublishedMaterialFresh } from "../../services/materialService";
import { deadlineMs, startMs, dateText } from "../../utils/studentTiming";
import {
  saveStudentEntry,
  saveStudentResult,
} from "../../services/studentService";
import MediaPlayer from "../ui/MediaPlayer";
import { mobileRatio, mobileHeightFactor } from "../../utils/mobileLessonLayout";
import ResultReceipt from "./ResultReceipt";
import "../../styles/student-v46.css";
import { scaledTextStyle, loadWebFont } from "../../utils/fonts";
import SolidSelect from "../ui/SolidSelect";

export default function StudentPlayer({previewMaterial=null,previewTarget=null}={}) {
  const preview=!!previewMaterial;
  const previewMode=previewTarget?.mode||"form";
  const previewStudent={name:"Contoh peserta",gender:"",className:previewMaterial?.className||"Kelas"};
  const code = decodeURIComponent(
    window.location.pathname.split("/play/")[1] || "",
  );
  const [material, setMaterial] = useState(previewMaterial);
  const [loading, setLoading] = useState(!preview);

  const [student, setStudent] = useState(preview&&previewMode!=="form"?previewStudent:null);
  const [entryId, setEntryId] = useState(null);
  const [resultSaved, setResultSaved] = useState(false);
  const [mode, setMode] = useState(preview?previewMode:"form");
  const [resultId,setResultId]=useState(null);
  const [startedAt,setStartedAt]=useState(null),[finishedAt,setFinishedAt]=useState(null);
  const [slideIndex, setSlideIndex] = useState(previewMode==="slide"?previewTarget?.index||0:0);
  const [quizIndex, setQuizIndex] = useState(previewMode==="quiz"?previewTarget?.index||0:0);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [formError, setFormError] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [clock,setClock]=useState(Date.now);
  const [entryBusy,setEntryBusy]=useState(false);
  const [resultError,setResultError]=useState("");
  const [resultBusy,setResultBusy]=useState(false);
  const [retryResult,setRetryResult]=useState(0);
  const [accessError,setAccessError]=useState("");
  const resultLock=useRef(false),entryLock=useRef(false);
  const currentDeadline=deadlineMs(material),currentStart=startMs(material);
  const closed=!preview&&currentDeadline!==null&&clock>=currentDeadline;
  const tooEarly=!preview&&currentStart!==null&&clock<currentStart;
  useEffect(()=>{const t=setInterval(()=>setClock(Date.now()),1000);return()=>clearInterval(t)},[]);
  async function verifyAccess(){
    if(preview)return previewMaterial;
    const fresh=await getPublishedMaterialFresh(code);
    if(!fresh)throw new Error("Materi belum dipublikasikan atau tidak tersedia.");
    const now=Date.now(),until=deadlineMs(fresh),from=startMs(fresh);
    setMaterial(old=>old?{...old,availableUntil:fresh.availableUntil||"",availableFrom:fresh.availableFrom||"",accessDeadlineMs:until,accessStartMs:from}:fresh);
    setClock(now);
    if(from!==null&&now<from)throw new Error("Materi belum mulai tersedia.");
    if(until!==null&&now>=until)throw new Error("Batas waktu pengerjaan sudah berakhir.");
    return fresh;
  }
  async function refreshAccess(){
    try{await verifyAccess();setAccessError("");setFormError("");}
    catch(e){setAccessError(e.code==="permission-denied"?"Materi tidak tersedia atau batas waktu sudah berakhir.":e.message||"Akses belum tersedia.");}
  }
  useEffect(()=>{
    if(preview||mode!=="result"||!student||!material||!entryId||resultSaved||resultLock.current)return;
    if(closed||tooEarly){setResultError("Batas waktu tidak mengizinkan pengiriman hasil.");return;}
    resultLock.current=true;setResultBusy(true);setResultError("");
    const q=material.questions||[],correctCount=answers.filter(a=>a?.correct).length,score=q.length?Math.round(correctCount/q.length*100):0;
    (async()=>{
      try{
        await verifyAccess();
        const savedTime=Date.now();
        const id=await saveStudentResult({entryId,shareCode:code,materialId:material.id,materialTitle:material.title,student,answers,score,correctCount,totalQuestions:q.length,instructorName:material.instructorName||material.certificateSigner||"",subject:material.subject||"",receiptStartedAtMs:startedAt,receiptFinishedAtMs:savedTime});
        setResultId(id);setFinishedAt(savedTime);setResultSaved(true);
      }catch(e){setResultError(e.code==="permission-denied"?"Hasil ditolak: tenggat berakhir atau akses ditutup.":e.message||"Hasil belum tersimpan. Coba lagi.");}
      finally{resultLock.current=false;setResultBusy(false);}
    })();
  },[mode,entryId,retryResult,resultSaved]);


  useEffect(() => {
    if(preview)return;
    async function load() {
      try {
        const online = await getPublishedMaterialFresh(code);
        if (online) {
          setMaterial(online);
          localStorage.setItem(
            `jeniusppt_package_${code}`,
            JSON.stringify(online),
          );
          return;
        }
      } catch (e) {
        console.error(e);
        if(e.code==="permission-denied")setAccessError("Materi belum tersedia atau batas waktu pengerjaan telah berakhir.");
      }

      const saved = localStorage.getItem(`jeniusppt_package_${code}`);
      try{
        const cached=saved?JSON.parse(saved):null;
        setMaterial(cached);
        if(cached&&(deadlineMs(cached)!==null||startMs(cached)!==null))setAccessError("Periksa koneksi atau batas waktu materi. Akses daring perlu diverifikasi.");
      }catch{setMaterial(null);}
      setLoading(false);
    }

    load().finally(() => setLoading(false));
  }, [code]);

  useEffect(() => {
    if (mode !== "quiz" || picked !== null || closed || tooEarly || accessError) return undefined;
    if(preview){setTimeLeft(Math.max(5,Number(material?.questions?.[quizIndex]?.timer||15)));return;}
    const question = material?.questions?.[quizIndex];
    const seconds = Math.max(5, Number(question?.timer || 15));
    setTimeLeft(seconds);
    const timer = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current > 1) return current - 1;
        window.clearInterval(timer);
        setPicked((chosen) => chosen === null ? -1 : chosen);
        setAnswers((previous) => {
          if (previous[quizIndex]) return previous;
          const copy = [...previous];
          copy[quizIndex] = {
            question: question?.question,
            picked: -1,
            correctAnswer: question?.type === "truefalse"
              ? (question.answer === true || question.answer === "Benar" || question.answer === 0 ? 0 : 1)
              : Number(question?.answer ?? question?.correctAnswer ?? 0),
            correct: false,
            timedOut: true,
          };
          return copy;
        });
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, quizIndex, material?.questions, picked, closed, tooEarly, accessError]);

  useEffect(()=>{for(const slide of material?.slides||[]){for(const style of [slide.titleStyle,slide.bodyStyle,...(slide.elements||[]).map(e=>e.style)])if(style?.fontFamily)loadWebFont(style.fontFamily)}},[material?.slides]);

  if (loading) {
    return (
      <main className="student-clean">
        <h1>Membuka materi...</h1>
      </main>
    );
  }

  if (!material) {
    return (
      <main className="student-clean">
        <section className="student-box">
          <h1>{accessError?"Materi tidak tersedia":"Materi tidak ditemukan"}</h1>
          <p>{accessError||"Link siswa belum aktif atau materi belum dipublish."}</p>
          <button onClick={refreshAccess}>Periksa kembali</button>
        </section>
      </main>
    );
  }

  const slides = material.slides || [];
  const mobileClass="student-clean jp46-lesson"+(preview?" jp46-local-preview":"");
  const mobileStyle={"--jp-mobile-ratio":mobileRatio(material.slideSize),"--jp-mobile-card-factor":mobileHeightFactor(material.slideSize)};
  const questions = material.questions || [];
  const currentSlide = slides[slideIndex];
  const currentQuiz = questions[quizIndex];
  const slideSourceWidth = Number(material.slideSize?.width) || 1920;

  const correctCount = answers.filter((a) => a.correct).length;
  const score = questions.length
    ? Math.round((correctCount / questions.length) * 100)
    : 0;
  const grade = scoreBand(score,material);
  const passingScore = grade.kkm;
  const resultMessage =
    score > passingScore
      ? material.successMessage || "Lulus dengan hasil sangat baik"
      : score === passingScore
        ? material.equalMessage || "Lulus sesuai nilai minimum"
        : material.failMessage || "Belum memenuhi nilai minimum";
  if ((closed || tooEarly || accessError) && !resultSaved && !(mode==="result"&&resultBusy)) {
    return <main className="student-clean"><section className="student-box">
      <h1>{closed?"Waktu pengerjaan berakhir":tooEarly?"Materi belum tersedia":"Akses perlu diverifikasi"}</h1>
      <p>{closed?"Batas pengerjaan: "+dateText(currentDeadline):tooEarly?"Tersedia mulai "+dateText(currentStart):accessError}</p>
      <p>Jika pengajar memberikan waktu tambahan, periksa kembali tanpa memuat ulang halaman ini.</p>
      <button onClick={refreshAccess}>Periksa kembali</button>
    </section></main>;
  }

  function normalizeAnswer(q) {
    if (q.type === "truefalse")
      return q.answer === true || q.answer === "Benar" || q.answer === 0
        ? 0
        : 1;
    return Number(q.answer ?? q.correctAnswer ?? 0);
  }

  function startQuizOrResult() {
    if (questions.length > 0) {
      setMode("quiz");
    } else {
      setMode("result");
    }
  }

  function chooseAnswer(value) {
    const correctAnswer = normalizeAnswer(currentQuiz);
    const isCorrect = value === correctAnswer;

    setPicked(value);

    setAnswers((prev) => {
      const copy = [...prev];
      copy[quizIndex] = {
        question: currentQuiz.question,
        picked: value,
        correctAnswer,
        correct: isCorrect,
      };
      return copy;
    });
  }

  function nextQuestion() {
    setPicked(null);
    if (quizIndex < questions.length - 1) {
      setQuizIndex(quizIndex + 1);
    } else {
      setMode("result");
    }
  }

  async function downloadCertificate() {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });
    const accent = material.certificateColor || "#f97316";
    pdf.setFillColor(255, 247, 237);
    pdf.rect(0, 0, 297, 210, "F");
    pdf.setDrawColor(accent);
    pdf.setLineWidth(3);
    pdf.rect(9, 9, 279, 192);
    pdf.setTextColor(accent);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    pdf.text(material.certificateIssuer || "JeniusPPT.online", 148.5, 34, {
      align: "center",
    });
    pdf.setTextColor(67, 20, 7);
    pdf.setFontSize(31);
    pdf.text(
      material.certificateTitle || "SERTIFIKAT PENYELESAIAN",
      148.5,
      57,
      { align: "center" },
    );
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(13);
    pdf.text("Diberikan kepada", 148.5, 78, { align: "center" });
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(27);
    pdf.setTextColor(accent);
    pdf.text(student.name, 148.5, 99, { align: "center" });
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(67, 20, 7);
    pdf.setFontSize(13);
    pdf.text(
      material.certificateDescription ||
        `Telah menyelesaikan materi “${material.title}”`,
      148.5,
      119,
      {
        align: "center",
      },
    );
    pdf.text(`Kelas ${student.className} dengan nilai ${score}`, 148.5, 131, {
      align: "center",
    });
    pdf.text(resultMessage, 148.5, 143, { align: "center" });
    pdf.setFontSize(11);
    pdf.text(
      new Date().toLocaleDateString("id-ID", { dateStyle: "long" }),
      148.5,
      164,
      { align: "center" },
    );
    pdf.setFont("helvetica", "bold");
    pdf.text(
      material.certificateSigner ||
        material.certificateIssuer ||
        "Guru / Pengajar",
      148.5,
      182,
      {
        align: "center",
      },
    );
    pdf.save(
      `sertifikat-${student.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${material.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf`,
    );
  }

  if (mode === "form") {
    return (
      <main className={mobileClass} style={mobileStyle}>
        <section className="student-box jp46-frame jp46-form-frame">
          <h1>{material.title}</h1>
          <p>Isi data terlebih dahulu untuk mulai belajar.</p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if(entryLock.current)return;
              if(preview){setStudent(previewStudent);setMode(slides.length?"slide":questions.length?"quiz":"result");return;}
              const f = new FormData(e.currentTarget);
              const studentData = {
                name: f.get("name"),
                gender: f.get("gender"),
                className: f.get("className"),
              };

              const accessInput = String(f.get("accessCode") || "").trim();
              if (
                material.accessCode &&
                accessInput !== String(material.accessCode).trim()
              ) {
                setFormError("Kode akses tidak sesuai.");
                return;
              }
              const attemptKey = `jeniusppt_attempt_${code}_${studentData.name.toLowerCase()}_${studentData.className.toLowerCase()}`;
              const used = Number(localStorage.getItem(attemptKey) || 0);
              if (material.attemptLimit > 0 && used >= material.attemptLimit) {
                setFormError(
                  `Batas ${material.attemptLimit} kali percobaan sudah tercapai.`,
                );
                return;
              }
              entryLock.current=true;setEntryBusy(true);setFormError("");
              try{
                const fresh=await verifyAccess();
                if(fresh.accessCode&&accessInput!==String(fresh.accessCode).trim())throw new Error("Kode akses telah berubah.");
                if(fresh.attemptLimit>0&&used>=fresh.attemptLimit)throw new Error("Batas percobaan sudah tercapai.");
                const id=await saveStudentEntry({shareCode:code,materialId:material.id,materialTitle:material.title,student:studentData});
                localStorage.setItem(attemptKey,String(used+1));setEntryId(id);setStartedAt(Date.now());setStudent(studentData);setMode(slides.length?"slide":questions.length?"quiz":"result");
              }catch(err){setFormError(err.code==="permission-denied"?"Akses tidak tersedia atau batas waktu berakhir.":err.message||"Tidak dapat memulai materi. Periksa koneksi.");}
              finally{entryLock.current=false;setEntryBusy(false);}
            }}
          >
            <input name="name" placeholder="Nama siswa" required defaultValue={preview?previewStudent.name:undefined}/>

            <SolidSelect name="gender" required defaultValue={preview?"Laki-laki":undefined}>
              <option value="">Jenis kelamin</option>
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </SolidSelect>

            <input name="className" placeholder="Nama kelas" required defaultValue={preview?previewStudent.className:undefined}/>

            {material.accessCode && (
              <input
                name="accessCode"
                placeholder="Kode akses materi"
                defaultValue={preview?material.accessCode:undefined}
                required
              />
            )}
            {formError && <div className="error-box">{formError}</div>}

            <button disabled={entryBusy}>{entryBusy?"Memeriksa akses…":"Mulai Materi"}</button>
          </form>
        </section>
      </main>
    );
  }

  if (mode === "slide") {
    return (
      <main className={mobileClass} style={mobileStyle}>
        <section className="student-presentation">
          <header className="student-session-bar">
            <span><b>{student.name}</b><small>{student.className}</small></span>
            <strong>Slide {slideIndex + 1} dari {slides.length}</strong>
          </header>
        <div
          key={`student-slide-${slideIndex}`}
          className={`student-slide-clean jp46-frame transition-${currentSlide?.transition || "fade"}`}
          style={{
            aspectRatio: `${material.slideSize?.width || 1920} / ${material.slideSize?.height || 1080}`,
            animationDuration: `${currentSlide?.duration || 700}ms`,
            ...(currentSlide?.background?.type === "image"
              ? { backgroundImage: `url(${currentSlide.background.value})` }
              : { background: currentSlide?.background?.value }),
            textAlign: currentSlide?.textAlign || "left",
          }}
        >
          <h1
            className="positioned-title"
            style={{
              ...scaledTextStyle(
                currentSlide?.titleStyle || {
                  fontFamily: "Arial",
                  fontSize: 62,
                  bold: true,
                  color: currentSlide?.titleColor || "#ffffff",
                },
                currentSlide?.titleColor || "#ffffff", slideSourceWidth,
              ),
              left: `${currentSlide?.titleBox?.x ?? 8}%`,
              top: `${currentSlide?.titleBox?.y ?? 12}%`,
              width: `${currentSlide?.titleBox?.w ?? 84}%`,
              height: `${currentSlide?.titleBox?.h ?? 20}%`,
              display: currentSlide?.titleBox?.hidden?"none":undefined,
              zIndex:20+(currentSlide?.layerOrder?.indexOf("__title")??0),
            }}
          >
            {currentSlide?.title ?? material.title}
          </h1>
          <p
            className="positioned-body"
            style={{
              ...scaledTextStyle(
                currentSlide?.bodyStyle || {
                  fontFamily: "Arial",
                  fontSize: 30,
                  color: currentSlide?.bodyColor || "#e4ecff",
                  lineHeight: 1.5,
                },
                currentSlide?.bodyColor || "#e4ecff", slideSourceWidth,
              ),
              left: `${currentSlide?.bodyBox?.x ?? 8}%`,
              top: `${currentSlide?.bodyBox?.y ?? 36}%`,
              width: `${currentSlide?.bodyBox?.w ?? 84}%`,
              height: `${currentSlide?.bodyBox?.h ?? 42}%`,
              display: currentSlide?.bodyBox?.hidden?"none":undefined,
              zIndex:20+(currentSlide?.layerOrder?.indexOf("__body")??1),
            }}
          >
            {currentSlide?.body ?? currentSlide?.content ?? "Materi belum memiliki isi."}
          </p>

          <div className="free-elements-layer preview-elements">
            {(currentSlide?.elements || []).filter((item) => !item.hidden).map((item, layerIndex) => (
              <div
                key={item.id}
                className={`free-element ${item.type} ${item.kind || ""}`}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  width: `${item.w}%`,
                  height: `${item.h}%`,
                  color: item.color,
                  background:
                    item.type === "shape" ? item.background : "transparent",
                  transform: `rotate(${item.rotation || 0}deg)`,
                  opacity: item.opacity ?? 1,
                  zIndex: 20 + (currentSlide?.layerOrder?.includes(item.id)?currentSlide.layerOrder.indexOf(item.id):layerIndex+2),
                  ...(item.type === "text"
                    ? scaledTextStyle(
                        item.style || {
                          color: item.color || "#fff",
                          fontSize: 32,
                          bold: true,
                        },
                        item.color || "#fff", slideSourceWidth,
                      )
                    : {}),
                }}
              >
                {item.type === "text" && item.text}
                {item.type === "shape" && item.kind === "table" && <span className="element-table">{Array.from({ length: 9 }).map((_, index) => <i key={index} />)}</span>}
                {item.type === "shape" && item.kind === "chart" && <span className="element-chart"><i/><i/><i/><i/></span>}
                {item.type === "shape" && !["table", "chart"].includes(item.kind) && <span className="shape-label">{item.text}</span>}
                {item.type === "sticker" &&
                  (item.src ? <img src={item.src} alt="Stiker" /> : item.text)}
                {item.type === "image" && (
                  <img src={item.src} alt="Elemen slide" />
                )}
                {(item.type === "video" || item.type === "audio") && (
                  <MediaPlayer item={item} />
                )}
              </div>
            ))}
          </div>

        </div>
          <div className="student-nav">
            <button
              disabled={slideIndex === 0}
              onClick={() => setSlideIndex(slideIndex - 1)}
            >
              Sebelumnya
            </button>

            {slideIndex < slides.length - 1 ? (
              <button onClick={() => setSlideIndex(slideIndex + 1)}>
                Lanjut
              </button>
            ) : (
              <button onClick={startQuizOrResult}>Mulai Kuis</button>
            )}
          </div>
        </section>
      </main>
    );
  }

  if (mode === "quiz") {
    const isTrueFalse = currentQuiz?.type === "truefalse";
    const options = isTrueFalse
      ? ["Benar", "Salah"]
      : currentQuiz?.options || [];

    return (
      <main className={mobileClass} style={mobileStyle}>
        <section className="student-box jp46-frame jp46-question-frame">
          <div className={`quiz-timer-bar ${timeLeft <= 5 ? "ending" : ""}`}>
            <span>Soal {quizIndex + 1} dari {questions.length}</span>
            <b>{timeLeft} detik</b>
          </div>
          <h1>{currentQuiz?.question}</h1>

          <div className={"quiz-options-clean "+(isTrueFalse?"jp48-tf":"jp48-pg")}>
            {options.map((opt, i) => {
              const correctAnswer = normalizeAnswer(currentQuiz);
              const isCorrect = i === correctAnswer;
              const isPicked = picked === i;

              return (
                <button
                  key={i}
                  disabled={picked !== null}
                  className={
                    picked === null
                      ? ""
                      : isCorrect
                        ? "right"
                        : isPicked
                          ? "wrong"
                          : ""
                  }
                  onClick={() => chooseAnswer(i)}
                >
                  <b>
                    {isTrueFalse
                      ? i === 0
                        ? "✓"
                        : "✕"
                      : ["A", "B", "C", "D"][i]}
                  </b>
                  {opt}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="answer-info">
              {picked === -1 ? (
                <h2>⏱️ Waktu habis</h2>
              ) : picked === normalizeAnswer(currentQuiz) ? (
                <h2>✅ Jawaban benar</h2>
              ) : (
                <h2>❌ Jawaban salah</h2>
              )}

              <p>
                Jawaban yang benar:{" "}
                <b>{options[normalizeAnswer(currentQuiz)]}</b>
              </p>

              <button onClick={nextQuestion}>
                {quizIndex < questions.length - 1
                  ? "Soal Berikutnya"
                  : "Lihat Skor"}
              </button>
            </div>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className={mobileClass} style={mobileStyle}>
      <section className="student-box center jp46-frame jp46-result-frame jp48-result" data-grade={grade.band} style={{"--grade-fg":grade.fg,"--grade-bg":grade.bg,"--grade-solid":grade.solid}}>
        <h1>Skor Kamu</h1>
        {resultBusy&&<p>Memverifikasi dan menyimpan hasil…</p>}
        {resultError&&<div className="error-box">{resultError}<button onClick={()=>{setRetryResult(n=>n+1)}}>Coba simpan lagi</button></div>}
        {resultSaved&&<p>Hasil berhasil tersimpan.</p>}{preview&&<p>Preview hasil — tidak disimpan.</p>}
        <div className="jp48-score-summary"><div className="score-clean"><strong>{score}</strong><small> / 100</small></div><span className="jp48-score-label">{grade.text}</span><small>KKM {grade.kkm} · Batas kuning {grade.middle}</small></div>
        <p>
          {correctCount} benar dari {questions.length} soal
        </p>
        <p
          className={
            "result-message jp48-grade-message"
          }
        >
          {resultMessage}
        </p>

        {resultSaved&&resultId&&!preview&&<ResultReceipt id={resultId} student={student} material={material} score={score} correct={correctCount} total={questions.length} startedAt={startedAt} finishedAt={finishedAt}/>}
        {preview&&<div className="jp46-receipt-preview">Bukti hasil JPG tersedia setelah hasil peserta tersimpan.</div>}
        {material.certificateEnabled && score >= passingScore && resultSaved && (
          <button className="certificate-button" onClick={downloadCertificate}>
            Download Sertifikat PDF
          </button>
        )}

        <button
          disabled={resultBusy}
          onClick={() => {
            if(resultSaved&&!preview){window.location.href=`/play/${code}`;return;}
            setMode(slides.length?"slide":questions.length?"quiz":"result");
            setSlideIndex(0);
            setQuizIndex(0);
            setPicked(null);
            setAnswers([]);
          }}
        >
          Balik ke Awal Materi
        </button>

        <button
          onClick={() => {
            if(preview){setMode("form");setSlideIndex(0);setQuizIndex(0);setPicked(null);setAnswers([]);return;}
            window.location.href = `/play/${code}`;
          }}
        >
          Home
        </button>
      </section>
    </main>
  );
}
