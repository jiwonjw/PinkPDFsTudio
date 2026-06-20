// ====================================
// PDF Studio Pro V2
// Part 1
// ====================================

// PDF.js Worker

pdfjsLib.GlobalWorkerOptions.workerSrc =
"https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

// ====================================
// DOM
// ====================================

const pdfInput =
document.getElementById("pdfInput");

const pageList =
document.getElementById("pageList");

const pageTemplate =
document.getElementById("pageTemplate");

const previewCanvas =
document.getElementById("previewCanvas");

const dropZone =
document.getElementById("dropZone");

const pageCount =
document.getElementById("pageCount");

const selectedCount =
document.getElementById("selectedCount");

// ====================================
// 데이터
// ====================================

let pageData = [];

let currentPageIndex = -1;

// ====================================
// 로딩
// ====================================

function showLoading(){

    document
    .getElementById(
        "loadingOverlay"
    )
    .style.display =
    "flex";

}

function hideLoading(){

    document
    .getElementById(
        "loadingOverlay"
    )
    .style.display =
    "none";

}

// ====================================
// 상태바
// ====================================

function updateStatus(){

    pageCount.textContent =
    `총 ${pageData.length} 페이지`;

    const selected =
    pageData.filter(
        p => p.selected
    ).length;

    selectedCount.textContent =
    `선택 ${selected}개`;

}

// ====================================
// 이벤트
// ====================================

pdfInput.addEventListener(
    "change",
    handleFiles
);

// ====================================
// Drag & Drop
// ====================================

dropZone.addEventListener(
    "dragover",
    e=>{

        e.preventDefault();

        dropZone.classList.add(
            "dragover"
        );

    }
);

dropZone.addEventListener(
    "dragleave",
    ()=>{

        dropZone.classList.remove(
            "dragover"
        );

    }
);

dropZone.addEventListener(
    "drop",
    async e=>{

        e.preventDefault();

        dropZone.classList.remove(
            "dragover"
        );

        const files =
        [...e.dataTransfer.files]
        .filter(
            f =>
            f.type ===
            "application/pdf"
        );

        await processFiles(
            files
        );

    }
);

// ====================================
// 파일 선택
// ====================================

async function handleFiles(){

    const files =
    [...pdfInput.files];

    await processFiles(
        files
    );

}

// ====================================
// PDF 처리
// ====================================

async function processFiles(
    files
){

    if(
        files.length===0
    ){
        return;
    }

    showLoading();

    try{

        for(
            const file
            of files
        ){

            await loadPDF(
                file
            );

        }

   renderPageList();

updateStatus();

selectFirstPage();

    }

    catch(error){

        console.error(
            error
        );

        alert(
            error.message
        );

    }

    hideLoading();

}

// ====================================
// PDF 로드
// ====================================

async function loadPDF(
    file
){

    const bytes =
    (
        await file.arrayBuffer()
    ).slice(0);

    const pdf =
    await pdfjsLib
    .getDocument({

        data:
        bytes.slice(0)

    })
    .promise;

    for(
        let pageNo=1;
        pageNo<=pdf.numPages;
        pageNo++
    ){

        const page =
        await pdf.getPage(
            pageNo
        );

        const viewport = page.getViewport({
    scale: 1.5 // 0.45를 1.5 정도로 키워서 고화질로 렌더링
});


        const canvas =
        document.createElement(
            "canvas"
        );

        const ctx =
        canvas.getContext(
            "2d"
        );

        canvas.width =
        viewport.width;

        canvas.height =
        viewport.height;

        await page.render({

            canvasContext:
            ctx,

            viewport

        }).promise;

        pageData.push({

            fileName:
            file.name,

            bytes:
            bytes.slice(0),

            pageIndex:
            pageNo - 1,

            selected:
            false,

            rotation:
            0,

            thumbCanvas:
            canvas

        });

    }

}

// ====================================
// 페이지 목록 렌더링
// ====================================

function renderPageList(){

    pageList.innerHTML =
    "";

    pageData.forEach(

        (
            page,
            index
        )=>{

            const clone =
            pageTemplate
            .content
            .cloneNode(
                true
            );

            const item =
            clone.querySelector(
                ".pageItem"
            );

            const thumb =
            clone.querySelector(
                ".pageThumb"
            );

            const label =
            clone.querySelector(
                ".pageLabel"
            );

            const checkbox =
            clone.querySelector(
                ".selectPage"
            );

            // 썸네일

            const canvas =
            document
            .createElement(
                "canvas"
            );

            canvas.width =
            page.thumbCanvas.width;

            canvas.height =
            page.thumbCanvas.height;

            canvas
            .getContext("2d")
            .drawImage(

                page.thumbCanvas,

                0,
                0

            );

            thumb.appendChild(
                canvas
            );

            label.textContent =
            `페이지 ${
                index+1
            }`;

            checkbox.checked =
            page.selected;

            checkbox.addEventListener(

                "change",

                ()=>{

                    page.selected =
                    checkbox.checked;

                    updateStatus();

                }

            );

            item.addEventListener(

                "click",

                ()=>{

                    currentPageIndex =
                    index;

                    showPreview(
                        index
                    );

                    document
                    .querySelectorAll(
                        ".pageItem"
                    )
                    .forEach(

                        e=>e
                        .classList
                        .remove(
                            "active"
                        )

                    );

                    item.classList.add(
                        "active"
                    );

                }

            );

         pageList.appendChild(
    clone
);

        }

    );

    initializeSortable();

}
// ====================================
// 큰 미리보기
// ====================================

// ====================================
// 큰 미리보기
// ====================================

function showPreview(index){

    const page =
    pageData[index];

    if(!page){
        return;
    }

    const ctx =
    previewCanvas.getContext("2d");

    // 💖 90도, 270도 회전 상태 체크 (세로/가로 뒤바뀜 해결)
    const isRotated = page.rotation === 90 || page.rotation === 270;
    const baseWidth = page.thumbCanvas.width;
    const baseHeight = page.thumbCanvas.height;

    // 회전 여부에 따라 도화지(Canvas)의 실제 가로세로 비율을 완전히 전환해 줍니다.
    previewCanvas.width = isRotated ? baseHeight : baseWidth;
    previewCanvas.height = isRotated ? baseWidth : baseHeight;

    ctx.clearRect(
        0,
        0,
        previewCanvas.width,
        previewCanvas.height
    );

    ctx.save();

    ctx.translate(
        previewCanvas.width/2,
        previewCanvas.height/2
    );

    ctx.rotate(
        (page.rotation||0)
        * Math.PI / 180
    );

    // 💖 이미지를 그릴 때는 회전 전 순수 이미지 크기(baseWidth, baseHeight)를 기준으로 중심에 맞춰 그려야 찌그러지지 않습니다.
    ctx.drawImage(
        page.thumbCanvas,
        -baseWidth/2,
        -baseHeight/2,
        baseWidth,
        baseHeight
    );

    ctx.restore();

    // 💖 변경된 크기나 회전 상태에 맞춰 현재 확대/축소 스타일을 캔버스 뷰에 적용합니다.
    applyCurrentZoom();
}

// ====================================
// 선택 삭제
// ====================================

const deleteSelectedBtn =
document.getElementById(
    "deleteSelectedBtn"
);

deleteSelectedBtn
.addEventListener(

    "click",

    ()=>{

        const selectedCount =
        pageData.filter(
            p => p.selected
        ).length;

        if(
            selectedCount===0
        ){
            alert(
                "선택된 페이지가 없습니다."
            );
            return;
        }

        if(
            !confirm(
                `${selectedCount}개 페이지를 삭제할까요?`
            )
        ){
            return;
        }

        pageData =
        pageData.filter(
            p => !p.selected
        );

        currentPageIndex =
        -1;

        previewCanvas
        .getContext("2d")
        .clearRect(
            0,
            0,
            previewCanvas.width,
            previewCanvas.height
        );

        renderPageList();

        updateStatus();

    }

);

// ====================================
// Ctrl+A 전체 선택
// ====================================

document.addEventListener(

    "keydown",

    e=>{

        if(
            e.ctrlKey &&
            e.key.toLowerCase()==="a"
        ){

            e.preventDefault();

            pageData.forEach(
                p => p.selected = true
            );

            renderPageList();

            updateStatus();

        }

    }

);

// ====================================
// Delete 키 삭제
// ====================================

document.addEventListener(

    "keydown",

    e=>{

        if(
            e.key==="Delete"
        ){

            const selectedCount =
            pageData.filter(
                p=>p.selected
            ).length;

            if(
                selectedCount===0
            ){
                return;
            }

            pageData =
            pageData.filter(
                p => !p.selected
            );

            currentPageIndex =
            -1;

            renderPageList();

            updateStatus();

        }

    }

);

// ====================================
// 첫 페이지 자동 선택
// ====================================

function selectFirstPage(){

    if(
        pageData.length===0
    ){
        return;
    }

    currentPageIndex = 0;

    showPreview(0);

}
// ====================================
// SortableJS
// ====================================

// ====================================
// SortableJS
// ====================================

let sortable = null;

function initializeSortable(){

    if(sortable){
        sortable.destroy();
    }

    sortable = new Sortable(
        pageList,
        {
            animation: 150,
            ghostClass: "sortable-ghost",
            chosenClass: "sortable-chosen",

            // 👇 새롭게 추가된 스크롤 설정 부분 👇
            scroll: true,
            scrollSensitivity: 80,
            scrollSpeed: 20,
            forceFallback: true,
            // 👆 여기까지 👆

            onEnd: (evt) => {
                const oldIndex = evt.oldIndex;
                const newIndex = evt.newIndex;

                if(oldIndex === newIndex){
                    return;
                }

                const moved = pageData.splice(oldIndex, 1)[0];
                pageData.splice(newIndex, 0, moved);

                renderPageList();
                updateStatus();
            }
        }
    );
}

// ====================================
// 페이지 복제
// ====================================

const duplicateBtn =
document.getElementById(
    "duplicateBtn"
);

duplicateBtn.addEventListener(

    "click",

    ()=>{

        const selected =
        pageData.filter(
            p=>p.selected
        );

        if(
            selected.length===0
        ){

            alert(
                "복제할 페이지를 선택하세요."
            );

            return;

        }

        selected.forEach(

            page=>{

                pageData.push({

                    ...page,

                    bytes:
                    page.bytes.slice(0),

                    selected:false

                });

            }

        );

        renderPageList();

        updateStatus();

    }

);

// ====================================
// 회전
// ====================================

const rotateLeftBtn =
document.getElementById(
    "rotateLeftBtn"
);

const rotateRightBtn =
document.getElementById(
    "rotateRightBtn"
);

rotateLeftBtn.addEventListener(

    "click",

    ()=>{

        rotatePages(-90);

    }

);

rotateRightBtn.addEventListener(

    "click",

    ()=>{

        rotatePages(90);

    }

);

function rotatePages(
    angle
){

    const selected =
    pageData.filter(
        p=>p.selected
    );

    if(
        selected.length===0
    ){

        alert(
            "회전할 페이지를 선택하세요."
        );

        return;

    }

    selected.forEach(

        page=>{

            page.rotation =
            (
                page.rotation +
                angle +
                360
            ) % 360;

        }

    );

    if(
        currentPageIndex>=0
    ){

        showPreview(
            currentPageIndex
        );

    }

}

// ====================================
// PDF 저장
// ====================================

const downloadBtn =
document.getElementById(
    "downloadBtn"
);

downloadBtn.addEventListener(

    "click",

    downloadPDF

);

async function downloadPDF(){

    if(
        pageData.length===0
    ){

        alert(
            "저장할 페이지가 없습니다."
        );

        return;

    }

    showLoading();

    try{

        const mergedPdf =
        await PDFLib
        .PDFDocument
        .create();

        for(
            const page
            of pageData
        ){

            const src =
            await PDFLib
            .PDFDocument
            .load(
                page.bytes.slice(0)
            );

            const copied =
            await mergedPdf
            .copyPages(

                src,

                [
                    page.pageIndex
                ]

            );

            const pdfPage =
            copied[0];

            if(
                page.rotation
            ){

                pdfPage.setRotation(

                    PDFLib
                    .degrees(
                        page.rotation
                    )

                );

            }

            mergedPdf.addPage(
                pdfPage
            );

        }

        const pdfBytes =
        await mergedPdf.save();

        const blob =
        new Blob(

            [pdfBytes],

            {
                type:
                "application/pdf"
            }

        );

        const url =
        URL.createObjectURL(
            blob
        );

        const a =
        document.createElement(
            "a"
        );

        a.href =
        url;

        a.download =
        "edited.pdf";

        document.body
        .appendChild(a);

        a.click();

        a.remove();

        URL.revokeObjectURL(
            url
        );

    }

    catch(error){

        console.error(
            error
        );

        alert(
            error.message
        );

    }

    hideLoading();

}

// ====================================
// 확대 / 축소 제어 로직 (안전장치 추가 ✨)
// ====================================

// 오류 방지를 위해 변수 선언을 맨 위로 끌어올립니다.
let isZoomedMode = false;
let zoomWidthValue = 0;

function applyCurrentZoom() {
    const zoomLabel = document.getElementById("zoomLabel");
    
    if (!isZoomedMode) {
        previewCanvas.style.width = "auto";
        previewCanvas.style.height = "auto";
        previewCanvas.style.maxWidth = "100%";
        previewCanvas.style.maxHeight = "100%";
        
        if (zoomLabel) zoomLabel.textContent = "맞춤";
    } else {
        previewCanvas.style.maxWidth = "none";
        previewCanvas.style.maxHeight = "none";
        previewCanvas.style.width = zoomWidthValue + "px";
        previewCanvas.style.height = "auto";
        
        const percent = Math.round((zoomWidthValue / previewCanvas.width) * 100);
        if (zoomLabel) zoomLabel.textContent = percent + "%";
    }
}

// 💖 '?' (옵셔널 체이닝)을 추가해서 버튼이 실수로 지워져도 에러가 나지 않게 방어합니다.
document.getElementById("zoomInBtn")?.addEventListener("click", () => {
    if (pageData.length === 0 || currentPageIndex < 0) return;
    if (!isZoomedMode) {
        zoomWidthValue = previewCanvas.clientWidth;
        isZoomedMode = true;
    }
    zoomWidthValue *= 1.2;
    applyCurrentZoom();
});

document.getElementById("zoomOutBtn")?.addEventListener("click", () => {
    if (pageData.length === 0 || currentPageIndex < 0) return;
    if (!isZoomedMode) {
        zoomWidthValue = previewCanvas.clientWidth;
        isZoomedMode = true;
    }
    zoomWidthValue /= 1.2;
    if (zoomWidthValue < previewCanvas.clientWidth * 0.5) {
        isZoomedMode = false;
    }
    applyCurrentZoom();
});

document.getElementById("zoomLabel")?.addEventListener("click", () => {
    isZoomedMode = false;
    applyCurrentZoom();
});