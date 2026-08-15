d3.json("data/shows.json")
  .then(async (data) => {

    /* =====================================================
       data
    ===================================================== */

    const shows = data.shows.map((d, i) => ({
      ...d,
      index: i,
      rating: Number(d.rating) || 0,
      hoursWatched: Number(d.hoursWatched) || 0,
      percentWatched: Number(d.percentWatched) || 0
    }));

    const colors = {
      ink: "#EDE8DF",
      background: "#12161A",
      coral: "#D9573D",
      teal: "#3FA89B",
      mustard: "#E0A63C",
      gray: "#8B8A84"
    };


    /* =====================================================
       normalize data
    ===================================================== */

    function percentValue(d) {
      const value = Number(d.percentWatched) || 0;

      return Math.max(
        0,
        Math.min(
          1,
          value > 1 ? value / 100 : value
        )
      );
    }


    function textField(d, camel, snake) {
      return String(
        d[camel] ||
        d[snake] ||
        ""
      ).trim();
    }


    function cleanStatus(d) {
      const status = String(
        d.status || ""
      )
        .toLowerCase()
        .trim();

      if (
        status.includes("abandon") ||
        status.includes("stopped")
      ) {
        return "abandoned";
      }

      if (
        status.includes("watching") ||
        status.includes("current") ||
        status.includes("up to date") ||
        status.includes("waiting")
      ) {
        return "watching";
      }

      if (percentValue(d) >= 0.98) {
        return "finished";
      }

      return "other";
    }


    shows.forEach(d => {
      d.cleanStatus = cleanStatus(d);

      d.noteText = textField(
        d,
        "notes",
        "note"
      );

      d.reasonText = textField(
        d,
        "reasonStopped",
        "reason_stopped"
      );

      d.favoriteText = textField(
        d,
        "favoriteCharacter",
        "favorite_character"
      );

      d.wasRewatched =
        String(d.rewatched || "")
          .toLowerCase()
          .trim() === "yes";
    });


    /* =====================================================
       shared helpers
    ===================================================== */

    function isQuestionable(d) {
      return (
        (
          percentValue(d) >= 0.75 &&
          d.rating <= 5
        ) ||
        (
          d.hoursWatched >= 90 &&
          d.rating <= 5
        )
      );
    }


    function statusColor(d) {
      if (d.cleanStatus === "abandoned") {
        return colors.coral;
      }

      if (d.cleanStatus === "watching") {
        return colors.mustard;
      }

      if (d.cleanStatus === "finished") {
        return colors.teal;
      }

      return colors.gray;
    }


    function ratingColor(d) {
      if (d.rating === 10) {
        return colors.coral;
      }

      if (d.rating >= 8) {
        return colors.teal;
      }

      return colors.ink;
    }


    function tooltipHTML(d) {
      const note =
        d.noteText ||
        d.reasonText;

      return `
        <strong>${d.show}</strong>

        ${d.rating}/10
        ·
        ${Math.round(
          percentValue(d) * 100
        )}% watched

        <br>

        ~${Math.round(
          d.hoursWatched
        )} hours

        ${
          d.favoriteText
            ? `
              <br>
              <span class="tooltip-muted">
                favorite: ${d.favoriteText}
              </span>
            `
            : ""
        }

        ${
          note
            ? `
              <span class="tooltip-note">
                ${note}
              </span>
            `
            : ""
        }
      `;
    }


    function moveTooltip(
      event,
      wrapper,
      tooltip
    ) {
      const bounds =
        wrapper.getBoundingClientRect();

      let x =
        event.clientX -
        bounds.left +
        14;

      let y =
        event.clientY -
        bounds.top -
        80;

      x = Math.max(
        8,
        Math.min(
          x,
          bounds.width - 238
        )
      );

      y = Math.max(
        8,
        y
      );

      tooltip
        .style(
          "left",
          `${x}px`
        )
        .style(
          "top",
          `${y}px`
        );
    }


    /* =====================================================
       main scrolly
    ===================================================== */

    const storyWrap =
      document.querySelector(
        ".story-chart"
      );

    const storySvg =
      d3.select(
        "#story-viz"
      );

    const storyTooltip =
      d3.select(
        "#story-tooltip"
      );

    const width =
      storyWrap.clientWidth;

    const height =
      storyWrap.clientHeight;

    storySvg.attr(
      "viewBox",
      `0 0 ${width} ${height}`
    );


    const margin = {
      top: 38,
      right: 44,
      bottom: 50,
      left: 48
    };


    const xScale =
      d3.scaleLinear()
        .domain([0, 1])
        .range([
          margin.left,
          width - margin.right
        ]);


    const yScale =
      d3.scaleLinear()
        .domain([0, 10])
        .range([
          height - margin.bottom,
          margin.top
        ]);


    const hoursScale =
      d3.scaleSqrt()
        .domain([
          0,
          d3.max(
            shows,
            d => d.hoursWatched
          ) || 1
        ])
        .range([
          4,
          width < 600
            ? 9
            : 12
        ]);


    const nodes =
      shows.map(d => ({
        ...d,
        radius:
          hoursScale(
            d.hoursWatched
          ),
        x: width / 2,
        y: height / 2
      }));


    const backgroundLayer =
      storySvg
        .append("g");


    const axisLayer =
      storySvg
        .append("g")
        .style(
          "opacity",
          0
        );


    const labelLayer =
      storySvg
        .append("g");


    const nodeLayer =
      storySvg
        .append("g");


    const annotationLayer =
      storySvg
        .append("g");


    /* =====================================================
       archive positions
    ===================================================== */

    const archiveColumns =
      width < 600
        ? 10
        : 12;


    const archiveRows =
      Math.ceil(
        nodes.length /
        archiveColumns
      );


    const spacing =
      Math.min(
        width < 600 ? 20 : 24,
        (
          width -
          margin.left -
          margin.right
        ) /
        archiveColumns
      );


    const gridWidth =
      (
        archiveColumns - 1
      ) *
      spacing;


    const gridHeight =
      (
        archiveRows - 1
      ) *
      spacing;


    const archiveStartX =
      width / 2 -
      gridWidth / 2;


    const archiveStartY =
      height / 2 -
      gridHeight / 2;


    nodes.forEach(
      (d, i) => {

        d.archiveX =
          archiveStartX +
          (
            i %
            archiveColumns
          ) *
          spacing;


        d.archiveY =
          archiveStartY +
          Math.floor(
            i /
            archiveColumns
          ) *
          spacing;
      }
    );


    /* =====================================================
       axes
    ===================================================== */

    const xAxis =
      d3.axisBottom(
        xScale
      )
        .tickValues([
          0,
          0.25,
          0.5,
          0.75,
          1
        ])
        .tickFormat(
          d =>
            `${d * 100}%`
        )
        .tickSize(0)
        .tickPadding(8);


    const yAxis =
      d3.axisLeft(
        yScale
      )
        .tickValues([
          0,
          2,
          4,
          6,
          8,
          10
        ])
        .tickSize(0)
        .tickPadding(8);


    axisLayer
      .append("g")
      .attr(
        "class",
        "chart-axis"
      )
      .attr(
        "transform",
        `translate(
          0,
          ${height - margin.bottom}
        )`
      )
      .call(
        xAxis
      );


    axisLayer
      .append("g")
      .attr(
        "class",
        "chart-axis"
      )
      .attr(
        "transform",
        `translate(
          ${margin.left},
          0
        )`
      )
      .call(
        yAxis
      );


    axisLayer
      .append("text")
      .attr(
        "class",
        "axis-title"
      )
      .attr(
        "x",
        width / 2
      )
      .attr(
        "y",
        height - 8
      )
      .attr(
        "text-anchor",
        "middle"
      )
      .text(
        "percent watched"
      );


    axisLayer
      .append("text")
      .attr(
        "class",
        "axis-title"
      )
      .attr(
        "transform",
        "rotate(-90)"
      )
      .attr(
        "x",
        -height / 2
      )
      .attr(
        "y",
        12
      )
      .attr(
        "text-anchor",
        "middle"
      )
      .text(
        "my rating"
      );


    /* =====================================================
       nodes
    ===================================================== */

    const circles =
      nodeLayer
        .selectAll(
          ".story-node"
        )
        .data(
          nodes,
          d => d.show
        )
        .join("circle")
        .attr(
          "class",
          "story-node"
        )
        .attr(
          "cx",
          width / 2
        )
        .attr(
          "cy",
          height / 2
        )
        .attr(
          "r",
          0
        )
        .attr(
          "fill",
          colors.ink
        )
        .attr(
          "fill-opacity",
          0.92
        );


    let currentState =
      "archive";

    let lockedShow =
      null;


    function normalRadius(d) {

      if (
        currentState === "archive" ||
        currentState === "status"
      ) {
        return 4.6;
      }

      if (
        currentState === "favorites"
      ) {
        return d.rating === 10
          ? Math.max(
              d.radius,
              10
            )
          : 1.5;
      }

      return d.radius;
    }


    function resetNodes() {

      circles
        .transition()
        .duration(120)
        .attr(
          "r",
          d => normalRadius(d)
        );
    }


    circles

      .on(
        "mouseenter",
        function(
          event,
          d
        ) {

          if (lockedShow) {
            return;
          }

          d3.select(this)
            .raise()
            .transition()
            .duration(120)
            .attr(
              "r",
              normalRadius(d) + 2.5
            );

          storyTooltip
            .style(
              "opacity",
              1
            )
            .html(
              tooltipHTML(d)
            );
        }
      )


      .on(
        "mousemove",
        function(event) {

          if (lockedShow) {
            return;
          }

          moveTooltip(
            event,
            storyWrap,
            storyTooltip
          );
        }
      )


      .on(
        "mouseleave",
        function() {

          if (lockedShow) {
            return;
          }

          resetNodes();

          storyTooltip
            .style(
              "opacity",
              0
            );
        }
      )


      .on(
        "click",
        function(
          event,
          d
        ) {

          event.stopPropagation();

          if (
            lockedShow ===
            d.show
          ) {

            lockedShow =
              null;

            storyTooltip
              .style(
                "opacity",
                0
              );

            resetNodes();

            return;
          }

          lockedShow =
            d.show;

          resetNodes();

          d3.select(this)
            .raise()
            .transition()
            .duration(120)
            .attr(
              "r",
              normalRadius(d) + 2.5
            );

          storyTooltip
            .style(
              "opacity",
              1
            )
            .html(
              tooltipHTML(d)
            );

          moveTooltip(
            event,
            storyWrap,
            storyTooltip
          );
        }
      );


    storySvg
      .on(
        "click",
        function() {

          lockedShow =
            null;

          storyTooltip
            .style(
              "opacity",
              0
            );

          resetNodes();
        }
      );


    /* =====================================================
       force simulation
    ===================================================== */

    const simulation =
      d3.forceSimulation(
        nodes
      )
        .velocityDecay(
          0.42
        )
        .alphaDecay(
          0.035
        )
        .on(
          "tick",
          () => {

            if (
              currentState !==
              "status"
            ) {
              return;
            }

            circles
              .attr(
                "cx",
                d => d.x
              )
              .attr(
                "cy",
                d => d.y
              );
          }
        )
        .stop();


    /* =====================================================
       state helpers
    ===================================================== */

    function clearAnnotations() {

      annotationLayer
        .selectAll("*")
        .remove();
    }


    function clearLabels() {

      labelLayer
        .selectAll("*")
        .remove();
    }


    function showAxes(
      opacity = 1
    ) {

      axisLayer
        .interrupt()
        .transition()
        .duration(320)
        .style(
          "opacity",
          opacity
        );
    }


    function hideAxes() {

      axisLayer
        .interrupt()
        .transition()
        .duration(220)
        .style(
          "opacity",
          0
        );
    }


    function removeQuestionZone() {

      backgroundLayer
        .selectAll(
          ".question-zone"
        )
        .remove();
    }


    function showRatingLegend() {

      labelLayer
        .selectAll(
          ".rating-legend"
        )
        .remove();


      const legend =
        labelLayer
          .append("g")
          .attr(
            "class",
            "rating-legend"
          )
          .attr(
            "transform",
            `translate(
              ${Math.max(
                70,
                width - 315
              )},
              24
            )`
          );


      const items = [
        {
          label: "10/10",
          color: colors.coral
        },
        {
          label: "8–9.5",
          color: colors.teal
        },
        {
          label: "under 8",
          color: colors.ink
        }
      ];


      const item =
        legend
          .selectAll("g")
          .data(items)
          .join("g")
          .attr(
            "transform",
            (d, i) =>
              `translate(
                ${i * 92},
                0
              )`
          );


      item
        .append("line")
        .attr(
          "class",
          "story-legend-line"
        )
        .attr(
          "x1",
          0
        )
        .attr(
          "x2",
          18
        )
        .attr(
          "y1",
          0
        )
        .attr(
          "y2",
          0
        )
        .attr(
          "stroke",
          d => d.color
        );


      item
        .append("text")
        .attr(
          "class",
          "story-legend"
        )
        .attr(
          "x",
          25
        )
        .attr(
          "y",
          3
        )
        .text(
          d => d.label
        );
    }

        /* =====================================================
       state 1 — archive
    ===================================================== */

    function archiveState(
      initial = false
    ) {

      currentState =
        "archive";

      simulation.stop();

      clearLabels();
      clearAnnotations();
      removeQuestionZone();
      hideAxes();

      circles
        .interrupt()
        .transition()
        .duration(
          initial
            ? 760
            : 620
        )
        .delay(
          initial
            ? (
                d,
                i
              ) =>
                i * 6
            : 0
        )
        .ease(
          d3.easeCubicInOut
        )
        .attr(
          "cx",
          d =>
            d.archiveX
        )
        .attr(
          "cy",
          d =>
            d.archiveY
        )
        .attr(
          "r",
          4.6
        )
        .attr(
          "fill",
          colors.ink
        )
        .attr(
          "fill-opacity",
          0.92
        );
    }


    /* =====================================================
       state 2 — status clusters
    ===================================================== */

    function statusState() {

      currentState =
        "status";

      clearLabels();
      clearAnnotations();
      removeQuestionZone();
      hideAxes();


      const statusOrder = [
        "finished",
        "abandoned",
        "watching",
        "other"
      ];


      const activeStatuses =
        statusOrder.filter(
          key =>
            nodes.some(
              d =>
                d.cleanStatus === key
            )
        );


      const centers =
        new Map();


      activeStatuses.forEach(
        (
          status,
          i
        ) => {

          centers.set(
            status,
            {
              x:
                (
                  i + 0.5
                ) *
                (
                  width /
                  activeStatuses.length
                ),

              y:
                height *
                0.58
            }
          );
        }
      );


      activeStatuses.forEach(
        status => {

          const center =
            centers.get(status);


          const count =
            nodes.filter(
              d =>
                d.cleanStatus ===
                status
            ).length;


          labelLayer
            .append("text")
            .attr(
              "class",
              "cluster-title"
            )
            .attr(
              "x",
              center.x
            )
            .attr(
              "y",
              44
            )
            .attr(
              "fill",
              status === "abandoned"
                ? colors.coral
                : status === "watching"
                  ? colors.mustard
                  : status === "finished"
                    ? colors.teal
                    : colors.gray
            )
            .text(
              status
            );


          labelLayer
            .append("text")
            .attr(
              "class",
              "cluster-count"
            )
            .attr(
              "x",
              center.x
            )
            .attr(
              "y",
              61
            )
            .text(
              `${count} shows`
            );
        }
      );


      nodes.forEach(
        d => {

          d.x =
            d.archiveX;

          d.y =
            d.archiveY;
        }
      );


      circles
        .interrupt()
        .transition()
        .duration(320)
        .attr(
          "r",
          4.6
        )
        .attr(
          "fill",
          d =>
            statusColor(d)
        )
        .attr(
          "fill-opacity",
          0.96
        );


      simulation
        .force(
          "x",
          d3.forceX(
            d =>
              centers.get(
                d.cleanStatus
              ).x
          )
            .strength(
              0.18
            )
        )
        .force(
          "y",
          d3.forceY(
            d =>
              centers.get(
                d.cleanStatus
              ).y
          )
            .strength(
              0.18
            )
        )
        .force(
          "collide",
          d3.forceCollide(
            6.5
          )
            .iterations(2)
        )
        .force(
          "charge",
          d3.forceManyBody()
            .strength(-2)
        )
        .alpha(
          0.9
        )
        .restart();
    }


    /* =====================================================
       state 3 — scatter
    ===================================================== */

    function scatterState() {

      currentState =
        "scatter";

      simulation.stop();

      clearLabels();
      clearAnnotations();
      removeQuestionZone();

      showAxes(1);
      showRatingLegend();


      circles
        .interrupt()
        .transition()
        .duration(
          820
        )
        .ease(
          d3.easeCubicInOut
        )
        .attr(
          "cx",
          d =>
            xScale(
              percentValue(d)
            )
        )
        .attr(
          "cy",
          d =>
            yScale(
              d.rating
            )
        )
        .attr(
          "r",
          d =>
            d.radius
        )
        .attr(
          "fill",
          d =>
            ratingColor(d)
        )
        .attr(
          "fill-opacity",
          0.84
        );
    }


    /* =====================================================
       state 4 — questionable
    ===================================================== */

    const questionable =
      nodes
        .filter(
          isQuestionable
        )
        .sort(
          (
            a,
            b
          ) =>
            b.hoursWatched -
            a.hoursWatched
        );


    function questionableState() {

      currentState =
        "questionable";

      simulation.stop();

      clearLabels();
      clearAnnotations();
      removeQuestionZone();

      showAxes(0.35);
      showRatingLegend();


      const zoneX =
        xScale(
          0.75
        );


      const zoneY =
        yScale(
          5
        );


      const zone =
        backgroundLayer
          .append("g")
          .attr(
            "class",
            "question-zone"
          )
          .style(
            "opacity",
            0
          );


      zone
        .append("rect")
        .attr(
          "x",
          zoneX
        )
        .attr(
          "y",
          zoneY
        )
        .attr(
          "width",
          width -
          margin.right -
          zoneX
        )
        .attr(
          "height",
          height -
          margin.bottom -
          zoneY
        )
        .attr(
          "rx",
          5
        )
        .attr(
          "fill",
          colors.coral
        )
        .attr(
          "fill-opacity",
          0.08
        )
        .attr(
          "stroke",
          colors.coral
        )
        .attr(
          "stroke-opacity",
          0.38
        );


      zone
        .append("text")
        .attr(
          "x",
          zoneX + 8
        )
        .attr(
          "y",
          zoneY + 15
        )
        .attr(
          "fill",
          colors.coral
        )
        .style(
          "font-family",
          '"Lora", serif'
        )
        .style(
          "font-size",
          "9px"
        )
        .style(
          "font-weight",
          "700"
        )
        .text(
          "questionable decisions"
        );


      zone
        .transition()
        .duration(350)
        .style(
          "opacity",
          1
        );


      const questionableNames =
        new Set(
          questionable.map(
            d => d.show
          )
        );


      circles
        .interrupt()
        .transition()
        .duration(520)
        .attr(
          "cx",
          d =>
            xScale(
              percentValue(d)
            )
        )
        .attr(
          "cy",
          d =>
            yScale(
              d.rating
            )
        )
        .attr(
          "r",
          d =>
            questionableNames.has(
              d.show
            )
              ? d.radius + 0.8
              : d.radius * 0.72
        )
        .attr(
          "fill",
          d =>
            questionableNames.has(
              d.show
            )
              ? colors.coral
              : colors.gray
        )
        .attr(
          "fill-opacity",
          d =>
            questionableNames.has(
              d.show
            )
              ? 1
              : 0.12
        );


      questionable
        .slice(
          0,
          width < 600
            ? 2
            : 4
        )
        .forEach(
          (
            d,
            i
          ) => {

            const x =
              xScale(
                percentValue(d)
              );


            const y =
              yScale(
                d.rating
              );


            const left =
              x >
              width *
              0.67;


            const labelX =
              left
                ? x - 12
                : x + 12;


            const anchor =
              left
                ? "end"
                : "start";


            const offset =
              i % 2 === 0
                ? -10
                : 16;


            annotationLayer
              .append("text")
              .attr(
                "class",
                "question-label"
              )
              .attr(
                "x",
                labelX
              )
              .attr(
                "y",
                y + offset
              )
              .attr(
                "text-anchor",
                anchor
              )
              .text(
                d.show
              );


            if (
              width >= 600
            ) {

              annotationLayer
                .append("text")
                .attr(
                  "class",
                  "question-detail"
                )
                .attr(
                  "x",
                  labelX
                )
                .attr(
                  "y",
                  y +
                  offset +
                  12
                )
                .attr(
                  "text-anchor",
                  anchor
                )
                .text(
                  `${d.rating}/10 · ${Math.round(
                    percentValue(d) *
                    100
                  )}% · ~${Math.round(
                    d.hoursWatched
                  )}h`
                );
            }
          }
        );
    }


    /* =====================================================
       state 5 — favorites
    ===================================================== */

    const favorites =
      nodes.filter(
        d =>
          d.rating === 10
      );


    function favoritesState() {

      currentState =
        "favorites";

      simulation.stop();

      clearLabels();
      clearAnnotations();
      removeQuestionZone();
      hideAxes();


      const names =
        new Set(
          favorites.map(
            d =>
              d.show
          )
        );


      const positions =
        new Map();


      const mobile =
        width < 600;


      if (mobile) {

        favorites.forEach(
          (
            d,
            i
          ) => {

            positions.set(
              d.show,
              {
                x:
                  width *
                  0.34,

                y:
                  42 +
                  i *
                  (
                    (
                      height -
                      84
                    ) /
                    Math.max(
                      1,
                      favorites.length -
                      1
                    )
                  )
              }
            );
          }
        );

      } else {

        const favoriteSpacing =
          width /
          (
            favorites.length +
            1
          );


        favorites.forEach(
          (
            d,
            i
          ) => {

            positions.set(
              d.show,
              {
                x:
                  favoriteSpacing *
                  (
                    i + 1
                  ),

                y:
                  height / 2
              }
            );
          }
        );
      }


      circles
        .interrupt()
        .transition()
        .duration(760)
        .ease(
          d3.easeCubicInOut
        )
        .attr(
          "cx",
          d =>
            names.has(
              d.show
            )
              ? positions.get(
                  d.show
                ).x
              : width / 2
        )
        .attr(
          "cy",
          d =>
            names.has(
              d.show
            )
              ? positions.get(
                  d.show
                ).y
              : height / 2
        )
        .attr(
          "r",
          d =>
            names.has(
              d.show
            )
              ? Math.max(
                  d.radius,
                  10
                )
              : 1.3
        )
        .attr(
          "fill",
          d =>
            names.has(
              d.show
            )
              ? colors.coral
              : colors.gray
        )
        .attr(
          "fill-opacity",
          d =>
            names.has(
              d.show
            )
              ? 1
              : 0
        );


      favorites.forEach(
        d => {

          const pos =
            positions.get(
              d.show
            );


          annotationLayer
            .append("text")
            .attr(
              "class",
              "favorite-label"
            )
            .attr(
              "x",
              mobile
                ? pos.x + 22
                : pos.x
            )
            .attr(
              "y",
              mobile
                ? pos.y + 3
                : pos.y + 33
            )
            .attr(
              "text-anchor",
              mobile
                ? "start"
                : "middle"
            )
            .text(
              d.show
            );
        }
      );
    }


    /* =====================================================
       scroll observer
    ===================================================== */

    function setStoryState(
      state
    ) {

      lockedShow =
        null;


      storyTooltip
        .style(
          "opacity",
          0
        );


      if (
        state === "archive"
      ) {
        archiveState();
      }


      if (
        state === "status"
      ) {
        statusState();
      }


      if (
        state === "scatter"
      ) {
        scatterState();
      }


      if (
        state === "questionable"
      ) {
        questionableState();
      }


      if (
        state === "favorites"
      ) {
        favoritesState();
      }
    }


    const storySteps =
      document.querySelectorAll(
        ".story-step"
      );


    const storyObserver =
      new IntersectionObserver(
        entries => {

          entries.forEach(
            entry => {

              if (
                !entry.isIntersecting
              ) {
                return;
              }


              storySteps.forEach(
                step =>
                  step.classList.remove(
                    "active"
                  )
              );


              entry.target
                .classList
                .add(
                  "active"
                );


              setStoryState(
                entry.target
                  .dataset
                  .state
              );
            }
          );
        },

        {
          rootMargin:
            "-22% 0px -55% 0px",

          threshold: 0
        }
      );


    storySteps.forEach(
      step =>
        storyObserver.observe(
          step
        )
    );


    archiveState(true);

        /* =====================================================
       notes themes
    ===================================================== */

    const themes = [

      {
        key:
          "cast",

        label:
          "cast change",

        words: [
          "replaced",
          "replacement",
          "cast change",
          "actress changed",
          "actor changed",
          "lead changed"
        ]
      },


      {
        key:
          "actor",

        label:
          "actor attachment",

        words: [
          "actor",
          "actress",
          "acting",
          "serenay",
          "çağatay",
          "cagatay",
          "kıvanç",
          "kivanc",
          "engin",
          "demet",
          "aras",
          "murat"
        ]
      },


      {
        key:
          "family",

        label:
          "family viewing",

        words: [
          "family",
          "with my family",
          "watched with"
        ]
      },


      {
        key:
          "plot",

        label:
          "plot went downhill",

        words: [
          "plot",
          "story",
          "went downhill",
          "became bad",
          "bad",
          "weird",
          "ridiculous"
        ]
      },


      {
        key:
          "bored",

        label:
          "lost interest",

        words: [
          "bored",
          "boring",
          "lost interest",
          "stopped caring",
          "dragged"
        ]
      },


      {
        key:
          "toxic",

        label:
          "too toxic",

        words: [
          "toxic",
          "toxicity"
        ]
      },


      {
        key:
          "chemistry",

        label:
          "chemistry matters",

        words: [
          "chemistry"
        ]
      },


      {
        key:
          "craft",

        label:
          "writing + direction",

        words: [
          "direction",
          "directing",
          "writing",
          "script",
          "scriptwriting",
          "cinematography"
        ]
      }
    ];


    function combinedText(d) {

      return (
        `${d.noteText} ${d.reasonText}`
      )
        .toLowerCase();
    }


    function getTheme(d) {

      if (d.wasRewatched) {
        return "rewatch";
      }


      const text =
        combinedText(d);


      const cast =
        themes.find(
          d =>
            d.key === "cast"
        );


      if (
        cast.words.some(
          word =>
            text.includes(word)
        )
      ) {
        return "cast";
      }


      for (
        const theme
        of themes
      ) {

        if (
          theme.key === "cast"
        ) {
          continue;
        }


        if (
          theme.words.some(
            word =>
              text.includes(word)
          )
        ) {
          return theme.key;
        }
      }


      return "other";
    }


    const themeLookup =
      new Map(
        themes.map(
          d => [
            d.key,
            d
          ]
        )
      );


    themeLookup.set(
      "rewatch",
      {
        key:
          "rewatch",

        label:
          "rewatch material"
      }
    );


    themeLookup.set(
      "other",
      {
        key:
          "other",

        label:
          "everything else"
      }
    );


    const noteNodes =
      shows
        .filter(
          d =>
            d.noteText ||
            d.reasonText ||
            d.wasRewatched
        )
        .map(
          d => ({
            ...d,
            theme:
              getTheme(d)
          })
        );


    const notesWrap =
      document.querySelector(
        ".notes-viz-wrap"
      );


    const notesSvg =
      d3.select(
        "#notes-viz"
      );


    const notesTooltip =
      d3.select(
        "#notes-tooltip"
      );


    const notesWidth =
      notesWrap.clientWidth;


    const notesHeight =
      notesWrap.clientHeight;


    notesSvg.attr(
      "viewBox",
      `0 0 ${notesWidth} ${notesHeight}`
    );


    const visibleThemeKeys =
      Array.from(
        new Set(
          noteNodes.map(
            d =>
              d.theme
          )
        )
      );


    visibleThemeKeys.sort(
      (
        a,
        b
      ) => {

        if (
          a === "other"
        ) {
          return 1;
        }


        if (
          b === "other"
        ) {
          return -1;
        }


        return 0;
      }
    );


    const themeColumns =
      notesWidth < 650
        ? 2
        : 3;


    const themeRows =
      Math.ceil(
        visibleThemeKeys.length /
        themeColumns
      );


    const themeCenters =
      new Map();


    visibleThemeKeys.forEach(
      (
        key,
        i
      ) => {

        const col =
          i %
          themeColumns;


        const row =
          Math.floor(
            i /
            themeColumns
          );


        themeCenters.set(
          key,
          {
            x:
              (
                col + 0.5
              ) *
              (
                notesWidth /
                themeColumns
              ),

            y:
              82 +
              (
                row + 0.5
              ) *
              (
                (
                  notesHeight -
                  125
                ) /
                themeRows
              )
          }
        );
      }
    );


    const themeData =
      visibleThemeKeys.map(
        key => ({
          key,

          center:
            themeCenters.get(
              key
            ),

          label:
            themeLookup.get(
              key
            ).label,

          count:
            noteNodes.filter(
              d =>
                d.theme === key
            ).length
        })
      );


    const themeGroups =
      notesSvg
        .selectAll(
          ".theme-group"
        )
        .data(
          themeData,
          d =>
            d.key
        )
        .join("g")
        .attr(
          "class",
          "theme-group"
        );


    themeGroups
      .append("text")
      .attr(
        "class",
        "theme-label"
      )
      .attr(
        "x",
        d =>
          d.center.x
      )
      .attr(
        "y",
        d =>
          d.center.y -
          58
      )
      .text(
        d =>
          d.label
      );


    themeGroups
      .append("text")
      .attr(
        "class",
        "theme-count"
      )
      .attr(
        "x",
        d =>
          d.center.x
      )
      .attr(
        "y",
        d =>
          d.center.y -
          42
      )
      .text(
        d =>
          `${d.count} shows`
      );


    themeGroups
      .append("line")
      .attr(
        "class",
        "theme-leader"
      )
      .attr(
        "x1",
        d =>
          d.center.x
      )
      .attr(
        "x2",
        d =>
          d.center.x
      )
      .attr(
        "y1",
        d =>
          d.center.y -
          34
      )
      .attr(
        "y2",
        d =>
          d.center.y -
          20
      );


    noteNodes.forEach(
      d => {

        d.x =
          notesWidth /
          2 +
          (
            Math.random() -
            0.5
          ) *
          50;


        d.y =
          notesHeight /
          2 +
          (
            Math.random() -
            0.5
          ) *
          50;
      }
    );


    const noteCircles =
      notesSvg
        .selectAll(
          ".note-node"
        )
        .data(
          noteNodes,
          d =>
            d.show
        )
        .join("circle")
        .attr(
          "class",
          "note-node"
        )
        .attr(
          "r",
          2
        )
        .attr(
          "fill",
          d =>
            d.rating === 10
              ? colors.coral
              : d.rating >= 8
                ? colors.teal
                : colors.ink
        )
        .attr(
          "fill-opacity",
          0.9
        );


    noteCircles
      .transition()
      .duration(620)
      .delay(
        (
          d,
          i
        ) =>
          i * 5
      )
      .attr(
        "r",
        4.5
      );


    d3.forceSimulation(
      noteNodes
    )
      .force(
        "x",
        d3.forceX(
          d =>
            themeCenters.get(
              d.theme
            ).x
        )
          .strength(
            0.18
          )
      )
      .force(
        "y",
        d3.forceY(
          d =>
            themeCenters.get(
              d.theme
            ).y
        )
          .strength(
            0.18
          )
      )
      .force(
        "collide",
        d3.forceCollide(
          6.5
        )
      )
      .force(
        "charge",
        d3.forceManyBody()
          .strength(-2)
      )
      .alphaDecay(
        0.025
      )
      .on(
        "tick",
        () => {

          noteCircles
            .attr(
              "cx",
              d => d.x
            )
            .attr(
              "cy",
              d => d.y
            );
        }
      );


    themeGroups

      .on(
        "mouseenter",
        function(
          event,
          theme
        ) {

          noteCircles
            .transition()
            .duration(180)
            .attr(
              "fill-opacity",
              d =>
                d.theme ===
                theme.key
                  ? 1
                  : 0.08
            )
            .attr(
              "r",
              d =>
                d.theme ===
                theme.key
                  ? 6
                  : 3.8
            );
        }
      )


      .on(
        "mouseleave",
        function() {

          noteCircles
            .transition()
            .duration(180)
            .attr(
              "fill-opacity",
              0.9
            )
            .attr(
              "r",
              4.5
            );
        }
      );


    noteCircles

      .on(
        "mouseenter",
        function(
          event,
          d
        ) {

          d3.select(this)
            .raise()
            .transition()
            .duration(100)
            .attr(
              "r",
              7.5
            );


          notesTooltip
            .style(
              "opacity",
              1
            )
            .html(
              tooltipHTML(d)
            );
        }
      )


      .on(
        "mousemove",
        function(event) {

          moveTooltip(
            event,
            notesWrap,
            notesTooltip
          );
        }
      )


      .on(
        "mouseleave",
        function() {

          d3.select(this)
            .transition()
            .duration(100)
            .attr(
              "r",
              4.5
            );


          notesTooltip
            .style(
              "opacity",
              0
            );
        }
      );

          /* =====================================================
       finale — 79 shows become the number
    ===================================================== */

    const totalHours =
      d3.sum(
        shows,
        d =>
          d.hoursWatched
      );


    const totalDays =
      totalHours / 24;


    const formattedDays =
      d3.format(
        ".1f"
      )(
        totalDays
      );


    d3.select(
      "#final-days"
    )
      .text(
        formattedDays
      );


    const finalWrap =
      document.querySelector(
        ".final-number-wrap"
      );


    const finalSvg =
      d3.select(
        "#final-number-viz"
      );


    const finalTooltip =
      d3.select(
        "#final-tooltip"
      );


    const finalWidth =
      finalWrap.clientWidth;


    const finalHeight =
      finalWrap.clientHeight;


    finalSvg.attr(
      "viewBox",
      `0 0 ${finalWidth} ${finalHeight}`
    );


    /*
    build the number with a clean seven-segment
    dot layout. every point is an actual show.
    */

    const segmentMap = {

      "0": [
        "a",
        "b",
        "c",
        "d",
        "e",
        "f"
      ],

      "1": [
        "b",
        "c"
      ],

      "2": [
        "a",
        "b",
        "g",
        "e",
        "d"
      ],

      "3": [
        "a",
        "b",
        "g",
        "c",
        "d"
      ],

      "4": [
        "f",
        "g",
        "b",
        "c"
      ],

      "5": [
        "a",
        "f",
        "g",
        "c",
        "d"
      ],

      "6": [
        "a",
        "f",
        "g",
        "e",
        "c",
        "d"
      ],

      "7": [
        "a",
        "b",
        "c"
      ],

      "8": [
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
        "g"
      ],

      "9": [
        "a",
        "b",
        "c",
        "d",
        "f",
        "g"
      ]
    };


    const segmentLines = {

      a: [
        [0.16, 0.06],
        [0.84, 0.06]
      ],

      b: [
        [0.90, 0.12],
        [0.90, 0.46]
      ],

      c: [
        [0.90, 0.54],
        [0.90, 0.88]
      ],

      d: [
        [0.16, 0.94],
        [0.84, 0.94]
      ],

      e: [
        [0.10, 0.54],
        [0.10, 0.88]
      ],

      f: [
        [0.10, 0.12],
        [0.10, 0.46]
      ],

      g: [
        [0.16, 0.50],
        [0.84, 0.50]
      ]
    };


    const characters =
      formattedDays
        .split("");


    const digitWidth =
      finalWidth < 600
        ? 48
        : 72;


    const digitHeight =
      finalWidth < 600
        ? 105
        : 145;


    const gap =
      finalWidth < 600
        ? 9
        : 14;


    const decimalWidth =
      finalWidth < 600
        ? 16
        : 22;


    const totalNumberWidth =
      characters.reduce(
        (
          sum,
          char
        ) =>
          sum +
          (
            char === "."
              ? decimalWidth
              : digitWidth
          ),
        0
      ) +
      gap *
      (
        characters.length -
        1
      );


    let cursorX =
      (
        finalWidth -
        totalNumberWidth
      ) /
      2;


    const topY =
      (
        finalHeight -
        digitHeight
      ) /
      2;


    const strokes = [];


    characters.forEach(
      char => {

        if (
          char === "."
        ) {

          strokes.push({
            type: "dot",

            x:
              cursorX +
              decimalWidth /
              2,

            y:
              topY +
              digitHeight *
              0.91,

            length:
              decimalWidth *
              0.8
          });


          cursorX +=
            decimalWidth +
            gap;


          return;
        }


        const segments =
          segmentMap[
            char
          ] || [];


        segments.forEach(
          key => {

            const [
              [x1, y1],
              [x2, y2]
            ] =
              segmentLines[
                key
              ];


            const ax =
              cursorX +
              x1 *
              digitWidth;


            const ay =
              topY +
              y1 *
              digitHeight;


            const bx =
              cursorX +
              x2 *
              digitWidth;


            const by =
              topY +
              y2 *
              digitHeight;


            strokes.push({
              type:
                "line",

              x1:
                ax,

              y1:
                ay,

              x2:
                bx,

              y2:
                by,

              length:
                Math.hypot(
                  bx - ax,
                  by - ay
                )
            });
          }
        );


        cursorX +=
          digitWidth +
          gap;
      }
    );


    const totalStrokeLength =
      d3.sum(
        strokes,
        d =>
          d.length
      );


    const counts =
      strokes.map(
        stroke =>
          Math.max(
            1,
            Math.round(
              shows.length *
              stroke.length /
              totalStrokeLength
            )
          )
      );


    let countDiff =
      shows.length -
      d3.sum(
        counts
      );


    let adjustIndex =
      0;


    while (
      countDiff !== 0
    ) {

      const index =
        adjustIndex %
        counts.length;


      if (
        countDiff > 0
      ) {

        counts[index] +=
          1;

        countDiff -=
          1;

      } else if (
        counts[index] > 1
      ) {

        counts[index] -=
          1;

        countDiff +=
          1;
      }


      adjustIndex +=
        1;
    }


    const numberPoints =
      [];


    strokes.forEach(
      (
        stroke,
        strokeIndex
      ) => {

        const count =
          counts[
            strokeIndex
          ];


        if (
          stroke.type ===
          "dot"
        ) {

          const radius =
            finalWidth < 600
              ? 4
              : 5.5;


          for (
            let i = 0;
            i < count;
            i += 1
          ) {

            const angle =
              (
                Math.PI *
                2 *
                i
              ) /
              Math.max(
                1,
                count
              );


            numberPoints.push({
              x:
                stroke.x +
                Math.cos(
                  angle
                ) *
                radius,

              y:
                stroke.y +
                Math.sin(
                  angle
                ) *
                radius
            });
          }


          return;
        }


        for (
          let i = 0;
          i < count;
          i += 1
        ) {

          const t =
            count === 1
              ? 0.5
              : i /
                (
                  count -
                  1
                );


          numberPoints.push({
            x:
              stroke.x1 +
              (
                stroke.x2 -
                stroke.x1
              ) *
              t,

            y:
              stroke.y1 +
              (
                stroke.y2 -
                stroke.y1
              ) *
              t
          });
        }
      }
    );


    const finaleNodes =
      shows.map(
        (
          d,
          i
        ) => ({
          ...d,

          finalX:
            numberPoints[
              i
            ].x,

          finalY:
            numberPoints[
              i
            ].y
        })
      );


    function finalColor(d) {

      if (
        d.rating === 10
      ) {
        return colors.coral;
      }


      if (
        d.cleanStatus ===
        "watching"
      ) {
        return colors.mustard;
      }


      if (
        d.rating >= 8
      ) {
        return colors.teal;
      }


      return colors.ink;
    }


    const finalRadius =
      finalWidth < 600
        ? 3.8
        : 5.2;


    const finalHoverRadius =
      finalWidth < 600
        ? 6.2
        : 7.8;


    const finalDots =
      finalSvg
        .selectAll(
          ".final-show-dot"
        )
        .data(
          finaleNodes,
          d =>
            d.show
        )
        .join(
          "circle"
        )
        .attr(
          "class",
          "final-show-dot"
        )
        .attr(
          "cx",
          finalWidth /
          2
        )
        .attr(
          "cy",
          finalHeight /
          2
        )
        .attr(
          "r",
          2
        )
        .attr(
          "fill",
          colors.ink
        )
        .attr(
          "fill-opacity",
          0
        );


    let finaleAnimated =
      false;


    const finaleObserver =
      new IntersectionObserver(
        entries => {

          entries.forEach(
            entry => {

              if (
                !entry.isIntersecting ||
                finaleAnimated
              ) {
                return;
              }


              finaleAnimated =
                true;


              finalDots
                .transition()
                .duration(
                  1100
                )
                .delay(
                  (
                    d,
                    i
                  ) =>
                    i * 6
                )
                .ease(
                  d3.easeCubicInOut
                )
                .attr(
                  "cx",
                  d =>
                    d.finalX
                )
                .attr(
                  "cy",
                  d =>
                    d.finalY
                )
                .attr(
                  "r",
                  finalRadius
                )
                .attr(
                  "fill-opacity",
                  1
                );
            }
          );
        },

        {
          threshold:
            0.22
        }
      );


    finaleObserver.observe(
      document.querySelector(
        ".finale"
      )
    );


    let lockedFinalShow =
      null;


    finalDots

      .on(
        "mouseenter",
        function(
          event,
          d
        ) {

          if (
            lockedFinalShow
          ) {
            return;
          }


          d3.select(this)
            .raise()
            .transition()
            .duration(
              100
            )
            .attr(
              "r",
              finalHoverRadius
            )
            .attr(
              "fill",
              finalColor(d)
            );


          finalTooltip
            .style(
              "opacity",
              1
            )
            .html(
              tooltipHTML(d)
            );
        }
      )


      .on(
        "mousemove",
        function(event) {

          if (
            lockedFinalShow
          ) {
            return;
          }


          moveTooltip(
            event,
            finalWrap,
            finalTooltip
          );
        }
      )


      .on(
        "mouseleave",
        function() {

          if (
            lockedFinalShow
          ) {
            return;
          }


          d3.select(this)
            .transition()
            .duration(
              100
            )
            .attr(
              "r",
              finalRadius
            )
            .attr(
              "fill",
              colors.ink
            );


          finalTooltip
            .style(
              "opacity",
              0
            );
        }
      )


      .on(
        "click",
        function(
          event,
          d
        ) {

          event.stopPropagation();


          if (
            lockedFinalShow ===
            d.show
          ) {

            lockedFinalShow =
              null;


            finalTooltip
              .style(
                "opacity",
                0
              );


            finalDots
              .transition()
              .duration(
                100
              )
              .attr(
                "r",
                finalRadius
              )
              .attr(
                "fill",
                colors.ink
              );


            return;
          }


          lockedFinalShow =
            d.show;


          finalDots
            .transition()
            .duration(
              100
            )
            .attr(
              "r",
              finalRadius
            )
            .attr(
              "fill",
              colors.ink
            );


          d3.select(this)
            .raise()
            .transition()
            .duration(
              100
            )
            .attr(
              "r",
              finalHoverRadius
            )
            .attr(
              "fill",
              finalColor(d)
            );


          finalTooltip
            .style(
              "opacity",
              1
            )
            .html(
              tooltipHTML(d)
            );


          moveTooltip(
            event,
            finalWrap,
            finalTooltip
          );
        }
      );


    finalSvg
      .on(
        "click",
        function() {

          lockedFinalShow =
            null;


          finalTooltip
            .style(
              "opacity",
              0
            );


          finalDots
            .transition()
            .duration(
              100
            )
            .attr(
              "r",
              finalRadius
            )
            .attr(
              "fill",
              colors.ink
            );
        }
      );

  })


  .catch(
    error => {

      console.error(
        "error loading shows.json:",
        error
      );

  });